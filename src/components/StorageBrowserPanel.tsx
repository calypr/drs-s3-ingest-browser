import { createStorageBrowser } from '@aws-amplify/ui-react-storage/browser';
import '@aws-amplify/ui-react-storage/styles.css';
import { getS3Credentials, listS3Locations } from '../lib/drsClient';

const region = import.meta.env.VITE_AWS_REGION ?? 'us-west-2';
const accountId = import.meta.env.VITE_AWS_ACCOUNT_ID ?? '000000000000';

const { StorageBrowser } = createStorageBrowser({
  config: {
    region,
    accountId,
    listLocations: async () => ({ items: await listS3Locations() }),
    getLocationCredentials: async ({ scope, permission }) =>
      getS3Credentials({ scope, permission }),
    registerAuthListener: () => {
      // Integrate with IDP-Frontend auth/session bus here.
      // Return an unsubscribe function if your auth layer supports it.
    },
  },
});

export function StorageBrowserPanel() {
  return (
    <section className="gen3-card">
      <div className="gen3-section-header">
        <div>
          <h2>Authorized S3 locations</h2>
          <p>Browse, upload, download, and drag/drop within granted bucket prefixes.</p>
        </div>
      </div>
      <StorageBrowser pageSize={50} />
    </section>
  );
}
