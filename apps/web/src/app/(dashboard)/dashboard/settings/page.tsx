import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="p-6 lg:p-8 text-white">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="text-sm text-white/40 mt-1">Manage your account and workspace</p>
      </div>

      <div className="max-w-lg space-y-4">
        {/* Account */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Account</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-white/40 mb-1">Email</label>
              <p className="text-sm text-white">{session.user.email}</p>
            </div>
          </div>
        </div>

        {/* API Key */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">API Key</h2>
          <div className="flex items-center gap-3 p-3 bg-black/30 rounded-lg">
            <code className="text-xs text-[#a78bfa] font-mono flex-1">pk_live_••••••••••••••••••••••••</code>
            <button className="text-xs text-white/40 hover:text-white transition-colors px-2 py-1 rounded bg-white/10">
              Copy
            </button>
          </div>
          <p className="text-xs text-white/30 mt-2">Use this key with the PopupKit widget script.</p>
        </div>

        {/* Widget snippet */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-5">
          <h2 className="text-sm font-semibold text-white mb-3">Install Widget</h2>
          <div className="bg-black/40 rounded-lg p-3 overflow-x-auto">
            <pre className="text-xs text-green-400 whitespace-pre-wrap">{`<script src="https://cdn.popupkit.io/widget.js"
  data-key="pk_live_YOUR_KEY"
  async
></script>`}</pre>
          </div>
          <p className="text-xs text-white/30 mt-2">Add this snippet before the closing &lt;/body&gt; tag.</p>
        </div>

        {/* Danger zone */}
        <div className="rounded-xl border border-rose-500/20 p-5">
          <h2 className="text-sm font-semibold text-rose-400 mb-2">Danger Zone</h2>
          <p className="text-xs text-white/30 mb-4">These actions are irreversible.</p>
          <button className="px-4 py-2 rounded-lg border border-rose-500/30 text-rose-400 text-sm hover:bg-rose-500/10 transition-colors">
            Delete Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
