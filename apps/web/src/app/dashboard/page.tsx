import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const metadata = {
  title: "Dashboard",
};

async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export default async function DashboardPage() {
  const session = await requireAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="font-semibold text-gray-900">PopupKit</span>
            </div>
            <span className="text-sm text-gray-500">{session.user.email}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">🎯</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">
            Welcome to PopupKit
          </h1>
          <p className="text-gray-500 max-w-md mx-auto">
            Your dashboard is being built. Bolt is wiring up the API and Wren is
            designing the UI. Check back soon!
          </p>
          <div className="mt-8 p-6 bg-white rounded-xl border border-gray-200 max-w-sm mx-auto">
            <p className="text-sm font-mono text-gray-400 mb-2">Your API key</p>
            <p className="font-mono text-orange-600 text-sm break-all">
              pk_live_••••••••••••••••••••••••••••••••
            </p>
            <p className="text-xs text-gray-400 mt-3">
              Add 1 script tag to your site to activate popups
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
