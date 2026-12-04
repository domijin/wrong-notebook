import { getCurrentSession } from "@/lib/current-session";
import { getAppConfig } from "@/lib/config";
import { WorkspaceHome } from "@/components/workspace-home";
import { LandingPage } from "@/components/landing/landing-page";

export const dynamic = "force-dynamic";

export default async function Home() {
    const session = await getCurrentSession();
    if (session) {
        return <WorkspaceHome />;
    }

    const config = getAppConfig();
    return (
        <LandingPage
            allowRegistration={Boolean(config.allowRegistration)}
            isAuthenticated={false}
        />
    );
}
