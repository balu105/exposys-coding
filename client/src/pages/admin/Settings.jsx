import { Shield, Bell, Database } from 'lucide-react';

export default function Settings() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900">Platform Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Configure Exposys SecureCode platform settings</p>
      </div>
      {[
        { icon: Shield, title: 'Proctoring Defaults', desc: 'Set default proctoring settings for new tests', fields: [
          { label: 'Default Suspicion Threshold (%)', type: 'number', default: 75 },
          { label: 'Auto-terminate after N violations', type: 'number', default: 5 },
          { label: 'Enable AI face detection by default', type: 'toggle', default: true },
        ]},
        { icon: Bell, title: 'Notifications', desc: 'Configure email notification settings', fields: [
          { label: 'Notify admin on new registration', type: 'toggle', default: true },
          { label: 'Notify candidate on test assignment', type: 'toggle', default: true },
          { label: 'Send result email automatically', type: 'toggle', default: true },
        ]},
        { icon: Database, title: 'Platform Info', desc: 'Platform details and branding', fields: [
          { label: 'Platform Name', type: 'text', default: 'Exposys SecureCode' },
          { label: 'Organization Name', type: 'text', default: 'Exposys Data Labs' },
          { label: 'Support Email', type: 'email', default: 'support@exposysdatalabs.com' },
        ]},
      ].map(({ icon: Icon, title, desc, fields }) => (
        <div key={title} className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
              <Icon className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
              <p className="text-xs text-slate-400">{desc}</p>
            </div>
          </div>
          {fields.map(f => (
            <div key={f.label} className="flex items-center justify-between gap-4">
              <label className="text-sm font-medium text-slate-700">{f.label}</label>
              {f.type === 'toggle' ? (
                <button className={`relative w-11 h-6 rounded-full transition-colors ${f.default ? 'bg-primary-500' : 'bg-slate-300'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${f.default ? 'left-5' : 'left-0.5'}`} />
                </button>
              ) : (
                <input type={f.type} defaultValue={f.default}
                  className="input-field max-w-xs py-2 text-sm" />
              )}
            </div>
          ))}
        </div>
      ))}
      <button className="btn-primary">Save Settings</button>
    </div>
  );
}
