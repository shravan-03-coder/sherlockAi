import { apiClient } from '../api.js';
import { saveAuthSession, refreshDatasets } from '../state.js';
import { escapeHtml, icon, showToast } from '../icons.js';

export function renderAuthPage(container, { onSuccess, onBackToLanding }) {
  let isRegister = false;

  const render = () => {
    container.innerHTML = `
      <div class="auth-page fade-in">
        <div class="auth-card">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              <div class="brand-logo-sm">S</div>
              <div>
                <div class="font-bold">SHERLOCK AI</div>
                <div class="text-xs muted-text">Enterprise Data Detective</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="back-landing-btn">← Home</button>
          </div>

          <div class="tabs mb-4" style="width:100%;display:grid;grid-template-columns:1fr 1fr;">
            <button type="button" class="tab-btn ${!isRegister ? 'active' : ''}" id="tab-signin" style="justify-content:center;">Sign In</button>
            <button type="button" class="tab-btn ${isRegister ? 'active' : ''}" id="tab-register" style="justify-content:center;">Create Organization</button>
          </div>

          <div id="auth-error"></div>

          <form id="auth-form">
            ${isRegister ? `
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" class="input" id="auth-fullname" placeholder="Jane Doe" required />
              </div>
              <div class="form-group">
                <label class="form-label">Organization Name</label>
                <input type="text" class="input" id="auth-org" placeholder="Acme Analytics Corp" required />
              </div>
              <div class="form-group">
                <label class="form-label">Role</label>
                <select class="select" id="auth-role">
                  <option value="owner">Owner</option>
                  <option value="admin">Admin</option>
                  <option value="analyst" selected>Analyst</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label">Work Email</label>
              <input type="email" class="input" id="auth-email" placeholder="admin@sherlock.ai" required />
            </div>

            <div class="form-group">
              <label class="form-label">Password</label>
              <input type="password" class="input" id="auth-password" placeholder="••••••••••••" required />
            </div>

            <button type="submit" class="btn btn-primary" id="auth-submit-btn" style="width:100%;padding:11px;">
              ${isRegister ? 'Register & Launch Workspace' : 'Sign In to Workspace'}
            </button>
          </form>

          ${!isRegister ? `
            <div class="mt-4" style="padding-top:14px;border-top:1px solid var(--border-color);">
              <button type="button" class="btn btn-secondary btn-sm" id="fill-demo-btn" style="width:100%;">
                ${icon('sparkles')} Fill Demo Admin (admin@sherlock.ai)
              </button>
            </div>
          ` : ''}

          <div class="mt-4 text-xs muted-text flex items-center justify-center gap-2">
            ${icon('shield')} JWT + bcrypt + Tenant-Isolated SQL Sandbox
          </div>
        </div>
      </div>
    `;

    document.getElementById('back-landing-btn').onclick = onBackToLanding;
    document.getElementById('tab-signin').onclick = () => { isRegister = false; render(); };
    document.getElementById('tab-register').onclick = () => { isRegister = true; render(); };

    const demoBtn = document.getElementById('fill-demo-btn');
    if (demoBtn) {
      demoBtn.onclick = () => {
        document.getElementById('auth-email').value = 'admin@sherlock.ai';
        document.getElementById('auth-password').value = 'SherlockAdmin2026!';
      };
    }

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      const submitBtn = document.getElementById('auth-submit-btn');
      errBox.innerHTML = '';
      submitBtn.disabled = true;
      submitBtn.textContent = isRegister ? 'Creating workspace...' : 'Signing in...';

      try {
        const email = document.getElementById('auth-email').value.trim();
        const password = document.getElementById('auth-password').value;
        let res;
        if (isRegister) {
          const fullName = document.getElementById('auth-fullname').value.trim();
          const orgName = document.getElementById('auth-org').value.trim();
          const role = document.getElementById('auth-role').value;
          res = await apiClient.register({
            email,
            password,
            full_name: fullName,
            organization_name: orgName,
            role,
          });
        } else {
          res = await apiClient.login(email, password);
        }
        saveAuthSession(res.access_token, res.user);
        await refreshDatasets();
        showToast(`Welcome back, ${res.user.full_name}`, 'success');
        onSuccess();
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(err.message)}</span></div>`;
        submitBtn.disabled = false;
        submitBtn.textContent = isRegister ? 'Register & Launch Workspace' : 'Sign In to Workspace';
      }
    });
  };

  render();
}
