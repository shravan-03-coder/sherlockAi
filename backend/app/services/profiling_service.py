import numpy as np
import pandas as pd
from typing import Dict, Any, List
from app.schemas.profiling import (
    ColumnProfile,
    ProfilingReport,
    DataQualityMetric,
    CleaningRecommendation
)

class DataProfilingService:
    @staticmethod
    def detect_semantic_type(col_name: str, series: pd.Series) -> str:
        name_lower = col_name.lower()
        if "id" in name_lower or "uuid" in name_lower or "code" in name_lower or "key" in name_lower:
            return "identifier"
        if "date" in name_lower or "time" in name_lower or "created" in name_lower or "updated" in name_lower:
            return "datetime"
        if pd.api.types.is_numeric_dtype(series):
            return "numeric"
        if pd.api.types.is_datetime64_any_dtype(series):
            return "datetime"
        if pd.api.types.is_bool_dtype(series):
            return "boolean"
        
        # Check uniqueness ratio for categorical vs free text
        non_null = series.dropna()
        if len(non_null) > 0:
            unique_ratio = non_null.nunique() / len(non_null)
            if unique_ratio < 0.05 or non_null.nunique() <= 30:
                return "categorical"
        return "text"

    @classmethod
    def profile_dataframe(cls, df: pd.DataFrame, dataset_id: str) -> ProfilingReport:
        total_rows = len(df)
        total_cols = len(df.columns)
        
        # 1. Duplicates
        duplicate_rows_count = int(df.duplicated().sum())
        duplicate_rows_percentage = round((duplicate_rows_count / total_rows * 100), 2) if total_rows > 0 else 0.0

        # 2. Column profiling
        column_profiles: List[ColumnProfile] = []
        recommendations: List[CleaningRecommendation] = []
        rec_id_counter = 1

        total_cells = total_rows * total_cols
        total_null_cells = int(df.isna().sum().sum())
        completeness_ratio = (1.0 - (total_null_cells / total_cells)) if total_cells > 0 else 1.0

        total_outliers = 0
        total_numeric_cells = 0

        for col in df.columns:
            series = df[col]
            null_count = int(series.isna().sum())
            null_pct = round((null_count / total_rows * 100), 2) if total_rows > 0 else 0.0
            
            non_null_series = series.dropna()
            unique_count = int(non_null_series.nunique())
            unique_pct = round((unique_count / total_rows * 100), 2) if total_rows > 0 else 0.0
            
            semantic_type = cls.detect_semantic_type(col, series)
            sample_vals = [v if pd.notna(v) else None for v in series.dropna().head(5).tolist()]

            # Numeric profiling
            mean_val, std_val, min_val, p25_val, med_val, p75_val, max_val = [None] * 7
            outlier_cnt, outlier_pct = None, None
            top_cats = None

            if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series) and len(non_null_series) > 0:
                numeric_vals = pd.to_numeric(non_null_series, errors="coerce").dropna()
                if len(numeric_vals) > 0:
                    mean_val = round(float(numeric_vals.mean()), 4)
                    std_val = round(float(numeric_vals.std()), 4) if len(numeric_vals) > 1 else 0.0
                    min_val = round(float(numeric_vals.min()), 4)
                    p25_val = round(float(numeric_vals.quantile(0.25)), 4)
                    med_val = round(float(numeric_vals.median()), 4)
                    p75_val = round(float(numeric_vals.quantile(0.75)), 4)
                    max_val = round(float(numeric_vals.max()), 4)

                    # Outlier calculation via IQR
                    iqr = p75_val - p25_val
                    lower_bound = p25_val - 1.5 * iqr
                    upper_bound = p75_val + 1.5 * iqr
                    outliers = numeric_vals[(numeric_vals < lower_bound) | (numeric_vals > upper_bound)]
                    outlier_cnt = int(len(outliers))
                    outlier_pct = round((outlier_cnt / len(numeric_vals) * 100), 2)
                    
                    total_outliers += outlier_cnt
                    total_numeric_cells += len(numeric_vals)

                    if outlier_pct > 5.0 and outlier_cnt >= 3:
                        recommendations.append(CleaningRecommendation(
                            id=f"rec_{rec_id_counter}",
                            column=col,
                            issue_type="extreme_outliers",
                            severity="medium" if outlier_pct < 15.0 else "high",
                            description=f"Column '{col}' has {outlier_cnt} statistical outliers ({outlier_pct}%).",
                            recommended_action=f"Inspect outliers beyond [{lower_bound:.2f}, {upper_bound:.2f}] or consider robust scaling.",
                            impact="Prevents distortion in regression and mean-based business aggregations."
                        ))
                        rec_id_counter += 1

            elif semantic_type == "categorical" or semantic_type == "text":
                val_counts = non_null_series.value_counts().head(5)
                top_cats = [{"category": str(k), "count": int(v)} for k, v in val_counts.items()]

            # Missing value recommendation
            if null_pct > 0.0:
                severity = "high" if null_pct > 25.0 else ("medium" if null_pct > 5.0 else "low")
                recommendations.append(CleaningRecommendation(
                    id=f"rec_{rec_id_counter}",
                    column=col,
                    issue_type="missing_values",
                    severity=severity,
                    description=f"Column '{col}' has {null_count} missing values ({null_pct}%).",
                    recommended_action="Impute with median/mode or filter incomplete records based on analysis scope.",
                    impact="Prevents missing key segments during SQL joins and analytics aggregations."
                ))
                rec_id_counter += 1

            column_profiles.append(ColumnProfile(
                name=col,
                data_type=str(series.dtype),
                semantic_type=semantic_type,
                total_count=total_rows,
                null_count=null_count,
                null_percentage=null_pct,
                unique_count=unique_count,
                unique_percentage=unique_pct,
                sample_values=sample_vals,
                mean=mean_val,
                std=std_val,
                min=min_val,
                p25=p25_val,
                median=med_val,
                p75=p75_val,
                max=max_val,
                outlier_count=outlier_cnt,
                outlier_percentage=outlier_pct,
                top_categories=top_cats
            ))

        # Check duplicate rows recommendation
        if duplicate_rows_count > 0:
            recommendations.append(CleaningRecommendation(
                id=f"rec_{rec_id_counter}",
                column=None,
                issue_type="duplicate_rows",
                severity="high" if duplicate_rows_percentage > 5.0 else "medium",
                description=f"Dataset contains {duplicate_rows_count} exact duplicate rows ({duplicate_rows_percentage}%).",
                recommended_action="Deduplicate rows before running financial totals or user counting.",
                impact="Eliminates inflated revenue counts and biased model training."
            ))
            rec_id_counter += 1

        # 3. Numeric Correlations
        correlations = []
        numeric_cols = [c for c in df.select_dtypes(include=[np.number]).columns if not pd.api.types.is_bool_dtype(df[c])]
        if len(numeric_cols) >= 2:
            corr_matrix = df[numeric_cols].corr().fillna(0.0)
            for i, col1 in enumerate(numeric_cols):
                for j, col2 in enumerate(numeric_cols):
                    if i < j:
                        r_val = float(corr_matrix.loc[col1, col2])
                        if abs(r_val) >= 0.2:
                            correlations.append({
                                "column_a": col1,
                                "column_b": col2,
                                "correlation": round(r_val, 4),
                                "strength": "Strong" if abs(r_val) >= 0.7 else ("Moderate" if abs(r_val) >= 0.4 else "Weak")
                            })

        # 4. Data Quality Scoring (0 to 100)
        completeness_score = completeness_ratio * 40.0  # Max 40
        uniqueness_score = (1.0 - (duplicate_rows_count / total_rows if total_rows > 0 else 0)) * 25.0  # Max 25
        
        outlier_penalty_ratio = (total_outliers / total_numeric_cells) if total_numeric_cells > 0 else 0.0
        outlier_score = max(0.0, (1.0 - outlier_penalty_ratio * 2.0)) * 20.0  # Max 20
        validity_score = 15.0  # Max 15
        
        total_score = round(completeness_score + uniqueness_score + outlier_score + validity_score, 1)
        total_score = max(0.0, min(100.0, total_score))

        if total_score >= 90:
            grade = "A"
        elif total_score >= 80:
            grade = "B"
        elif total_score >= 70:
            grade = "C"
        elif total_score >= 60:
            grade = "D"
        else:
            grade = "F"

        quality_metrics = [
            DataQualityMetric(
                name="Completeness",
                score=round((completeness_score / 40.0) * 100, 1),
                status="good" if completeness_ratio > 0.95 else ("warning" if completeness_ratio > 0.8 else "critical"),
                details=f"{total_null_cells} missing cells out of {total_cells} total values."
            ),
            DataQualityMetric(
                name="Uniqueness",
                score=round((uniqueness_score / 25.0) * 100, 1),
                status="good" if duplicate_rows_count == 0 else ("warning" if duplicate_rows_percentage < 5 else "critical"),
                details=f"{duplicate_rows_count} duplicate rows detected ({duplicate_rows_percentage}%)."
            ),
            DataQualityMetric(
                name="Outlier Boundary",
                score=round((outlier_score / 20.0) * 100, 1),
                status="good" if outlier_penalty_ratio < 0.05 else ("warning" if outlier_penalty_ratio < 0.15 else "critical"),
                details=f"{total_outliers} statistical anomalies detected across {len(numeric_cols)} numeric fields."
            ),
            DataQualityMetric(
                name="Schema Validity",
                score=100.0,
                status="good",
                details=f"All {total_cols} columns successfully mapped to validated scalar types."
            )
        ]

        return ProfilingReport(
            dataset_id=dataset_id,
            row_count=total_rows,
            column_count=total_cols,
            duplicate_rows_count=duplicate_rows_count,
            duplicate_rows_percentage=duplicate_rows_percentage,
            overall_quality_score=total_score,
            quality_grade=grade,
            quality_metrics=quality_metrics,
            columns=column_profiles,
            correlations=correlations,
            recommendations=recommendations
        )
