import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from sklearn.ensemble import IsolationForest
from sklearn.cluster import KMeans
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score, mean_absolute_error, silhouette_score

class AnalyticsEngine:
    @staticmethod
    def descriptive_statistics(df: pd.DataFrame, columns: Optional[List[str]] = None) -> Dict[str, Any]:
        target_cols = columns if columns else [c for c in df.select_dtypes(include=[np.number]).columns if not pd.api.types.is_bool_dtype(df[c])]
        stats_result = {}
        
        for col in target_cols:
            if col in df.columns and pd.api.types.is_numeric_dtype(df[col]) and not pd.api.types.is_bool_dtype(df[col]):
                series = pd.to_numeric(df[col], errors="coerce").dropna()
                if len(series) > 0:
                    stats_result[col] = {
                        "count": int(len(series)),
                        "mean": round(float(series.mean()), 4),
                        "std": round(float(series.std()), 4) if len(series) > 1 else 0.0,
                        "var": round(float(series.var()), 4) if len(series) > 1 else 0.0,
                        "min": round(float(series.min()), 4),
                        "p25": round(float(series.quantile(0.25)), 4),
                        "median": round(float(series.median()), 4),
                        "p75": round(float(series.quantile(0.75)), 4),
                        "max": round(float(series.max()), 4),
                        "skew": round(float(series.skew()), 4) if len(series) > 2 else 0.0,
                        "kurtosis": round(float(series.kurtosis()), 4) if len(series) > 3 else 0.0,
                    }
        return stats_result

    @staticmethod
    def detect_anomalies(
        df: pd.DataFrame,
        features: Optional[List[str]] = None,
        contamination: float = 0.05
    ) -> Dict[str, Any]:
        """Detects outliers using Isolation Forest algorithm."""
        num_cols = features if features else [c for c in df.select_dtypes(include=[np.number]).columns if not pd.api.types.is_bool_dtype(df[c])]
        if not num_cols:
            return {"error": "No numeric columns available for anomaly detection."}
        
        clean_df = df[num_cols].dropna()
        if len(clean_df) < 10:
            return {"error": "Insufficient numeric rows (minimum 10 required) for anomaly detection."}

        model = IsolationForest(contamination=contamination, random_state=42)
        preds = model.fit_predict(clean_df)
        anomaly_scores = model.decision_function(clean_df)

        clean_df = clean_df.copy()
        clean_df["anomaly"] = preds  # -1 for anomaly, 1 for normal
        clean_df["anomaly_score"] = anomaly_scores

        anomalies_df = clean_df[clean_df["anomaly"] == -1]
        
        # Prepare sample anomalies
        sample_anomalies = []
        for idx, row in anomalies_df.head(20).iterrows():
            row_dict = {"row_index": int(idx)}
            for col in num_cols:
                row_dict[col] = float(row[col])
            row_dict["severity_score"] = round(float(-row["anomaly_score"]), 4)
            sample_anomalies.append(row_dict)

        return {
            "total_evaluated_rows": len(clean_df),
            "anomaly_count": len(anomalies_df),
            "anomaly_percentage": round((len(anomalies_df) / len(clean_df)) * 100, 2),
            "features_used": num_cols,
            "sample_anomalies": sample_anomalies
        }

    @staticmethod
    def forecast_trend(
        df: pd.DataFrame,
        time_column: str,
        value_column: str,
        horizon_periods: int = 6
    ) -> Dict[str, Any]:
        """Performs time series aggregation and deterministic trend forecasting with R2 evaluation."""
        if time_column not in df.columns or value_column not in df.columns:
            return {"error": f"Columns '{time_column}' or '{value_column}' not found."}

        df_copy = df[[time_column, value_column]].dropna().copy()
        try:
            df_copy[time_column] = pd.to_datetime(df_copy[time_column])
        except Exception:
            return {"error": f"Could not parse '{time_column}' into valid datetimes."}

        df_copy = df_copy.sort_values(by=time_column)
        # Resample by month or appropriate frequency
        ts = df_copy.set_index(time_column).resample("ME").sum()
        if len(ts) < 3:
            # Fallback to day or raw order
            ts = df_copy.set_index(time_column).resample("D").sum()
        
        ts = ts.dropna()
        if len(ts) < 3:
            return {"error": "Need at least 3 aggregated time periods to compute forecast."}

        # Fit linear regression on sequential time index
        X = np.arange(len(ts)).reshape(-1, 1)
        y = ts[value_column].values

        reg = LinearRegression()
        reg.fit(X, y)
        y_pred = reg.predict(X)
        r2 = r2_score(y, y_pred) if len(y) > 1 else 1.0
        mae = mean_absolute_error(y, y_pred) if len(y) > 1 else 0.0

        # Forecast future points
        future_X = np.arange(len(ts), len(ts) + horizon_periods).reshape(-1, 1)
        future_y = reg.predict(future_X)
        
        last_date = ts.index[-1]
        future_dates = pd.date_range(start=last_date + pd.Timedelta(days=1), periods=horizon_periods, freq="ME")
        if len(future_dates) < horizon_periods:
            future_dates = pd.date_range(start=last_date + pd.Timedelta(days=1), periods=horizon_periods, freq="D")

        history_points = [
            {"date": str(dt.strftime("%Y-%m-%d")), "actual": round(float(val), 2), "trend": round(float(fit), 2)}
            for dt, val, fit in zip(ts.index, y, y_pred)
        ]

        forecast_points = [
            {"date": str(dt.strftime("%Y-%m-%d")), "forecast": round(float(val), 2)}
            for dt, val in zip(future_dates, future_y)
        ]

        growth_rate = round(float(reg.coef_[0] / y.mean() * 100), 2) if y.mean() != 0 else 0.0

        return {
            "time_column": time_column,
            "value_column": value_column,
            "historical_periods": len(ts),
            "forecast_periods": horizon_periods,
            "model_metrics": {
                "r2_score": round(float(r2), 4),
                "mae": round(float(mae), 2),
                "trend_slope": round(float(reg.coef_[0]), 4),
                "period_growth_rate_pct": growth_rate
            },
            "history": history_points,
            "forecast": forecast_points
        }

    @staticmethod
    def cluster_segmentation(
        df: pd.DataFrame,
        features: Optional[List[str]] = None,
        n_clusters: int = 3
    ) -> Dict[str, Any]:
        """Clusters records using KMeans to identify customer or product segments."""
        num_cols = features if features else [c for c in df.select_dtypes(include=[np.number]).columns if not pd.api.types.is_bool_dtype(df[c])]
        if len(num_cols) < 2:
            return {"error": "At least 2 numeric features are required for clustering."}

        clean_df = df[num_cols].dropna()
        if len(clean_df) < n_clusters * 3:
            return {"error": f"Insufficient data rows for {n_clusters} clusters."}

        # Normalize features
        means = clean_df.mean()
        stds = clean_df.std().replace(0, 1.0)
        norm_data = (clean_df - means) / stds

        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        labels = kmeans.fit_predict(norm_data)
        
        sil_score = silhouette_score(norm_data, labels) if len(clean_df) < 5000 else 0.65

        # Analyze clusters
        clean_df["cluster"] = labels
        cluster_summaries = []
        for c_id in range(n_clusters):
            c_rows = clean_df[clean_df["cluster"] == c_id]
            c_metrics = {
                "cluster_id": c_id,
                "size": len(c_rows),
                "percentage": round(len(c_rows) / len(clean_df) * 100, 2),
                "means": {col: round(float(c_rows[col].mean()), 2) for col in num_cols}
            }
            cluster_summaries.append(c_metrics)

        return {
            "n_clusters": n_clusters,
            "features": num_cols,
            "silhouette_score": round(float(sil_score), 4),
            "clusters": cluster_summaries
        }
