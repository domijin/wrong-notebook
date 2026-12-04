import { getCurrentSession } from "@/lib/current-session";
import { getAppConfig } from "@/lib/config";
import { LandingPage } from "@/components/landing/landing-page";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
    const session = await getCurrentSession();
    const config = getAppConfig();

    return (
        <LandingPage
            allowRegistration={Boolean(config.allowRegistration)}
            isAuthenticated={Boolean(session)}
        />
    );
}
