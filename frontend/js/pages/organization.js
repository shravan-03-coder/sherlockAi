import { apiClient } from '../api.js';
import { escapeHtml, formatDate, icon, openModal, closeModal, showToast } from '../icons.js';

export async function renderOrganizationPage(container) {
  let org = null;
  let members = [];
  let workspaces = [];
  let errorMsg = '';

  async function loadAll() {
    try {
      const [o, m, w] = await Promise.all([
        apiClient.getOrganizationDetails(),
        apiClient.listMembers(),
        apiClient.listWorkspaces(),
      ]);
      org = o;
      members = m;
      workspaces = w;
    } catch (err) {
      errorMsg = err.message;
    }
  }

  await loadAll();

  const render = () => {
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('building')} ${escapeHtml(org?.name || 'Organization & RBAC')}</h1>
            <p class="page-subtitle">Manage multi-tenant workspaces, organization members, and role-based access control.</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" class="btn btn-secondary" id="org-new-ws-btn">${icon('plus')} New Workspace</button>
            <button type="button" class="btn btn-primary" id="org-invite-btn">${icon('plus')} Invite Member</button>
          </div>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(errorMsg)}</span></div>` : ''}

        <div class="grid grid-3 mb-6">
          <div class="card"><div class="kpi-label">Team Members</div><div class="kpi-value">${members.length}</div></div>
          <div class="card"><div class="kpi-label">Workspaces</div><div class="kpi-value">${workspaces.length}</div></div>
          <div class="card"><div class="kpi-label">Security Governance</div><div class="kpi-value" style="color:var(--emerald);">RBAC Enforced</div></div>
        </div>

        <div class="card mb-6">
          <h3 class="section-title">${icon('building')} Workspaces</h3>
          <div class="grid grid-3">
            ${workspaces.map((ws) => `
              <div style="padding:16px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                <div class="font-bold mb-1">${escapeHtml(ws.name)}</div>
                <p class="text-xs muted-text mb-3">${escapeHtml(ws.description || 'General organizational workspace.')}</p>
                <div class="text-xs muted-text">Created: ${formatDate(ws.created_at)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <h3 class="section-title">${icon('shield')} Organization Members</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                ${members.map((m) => `
                  <tr>
                    <td class="font-semibold">${escapeHtml(m.full_name)}</td>
                    <td class="mono text-xs">${escapeHtml(m.email)}</td>
                    <td><span class="badge badge-brand">${escapeHtml(m.role.toUpperCase())}</span></td>
                    <td><span class="badge ${m.is_active ? 'badge-success' : 'badge-danger'}">${m.is_active ? 'Active' : 'Disabled'}</span></td>
                    <td class="text-xs muted-text">${formatDate(m.created_at)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('org-new-ws-btn').onclick = () => {
      openModal('Create Workspace', `
        <form id="modal-ws-form">
          <div class="form-group">
            <label class="form-label">Workspace Name</label>
            <input type="text" class="input" id="ws-name" placeholder="Q4 Revenue Audit" required />
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="textarea" id="ws-desc" rows="3" placeholder="Datasets and investigation threads for finance team."></textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" id="ws-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Workspace</button>
          </div>
        </form>
      `);
      document.getElementById('ws-cancel-btn').onclick = closeModal;
      document.getElementById('modal-ws-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiClient.createWorkspace({
            name: document.getElementById('ws-name').value.trim(),
            description: document.getElementById('ws-desc').value.trim(),
          });
          closeModal();
          await loadAll();
          showToast('Workspace created.', 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    };

    document.getElementById('org-invite-btn').onclick = () => {
      openModal('Invite Team Member', `
        <form id="modal-inv-form">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" class="input" id="inv-name" placeholder="Alex Rivera" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" class="input" id="inv-email" placeholder="alex@company.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Role</label>
            <select class="select" id="inv-role">
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Initial Password</label>
            <input type="text" class="input mono" id="inv-pass" value="WelcomeSherlock2026!" required />
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" id="inv-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">Invite Member</button>
          </div>
        </form>
      `);
      document.getElementById('inv-cancel-btn').onclick = closeModal;
      document.getElementById('modal-inv-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiClient.inviteMember({
            full_name: document.getElementById('inv-name').value.trim(),
            email: document.getElementById('inv-email').value.trim(),
            role: document.getElementById('inv-role').value,
            initial_password: document.getElementById('inv-pass').value,
          });
          closeModal();
          await loadAll();
          showToast('Team member invited successfully.', 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    };
  };

  render();
}
