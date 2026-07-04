import {EventSchemas, Inngest} from 'inngest';

/**
 * The event catalogue for every async workflow described in PRD §9. Typed
 * end-to-end: `inngest.send({name: 'prd/generate.requested', data: {...}})`
 * is checked against this map at compile time.
 */
type Events = {
  'feature-request/clarified': {
    data: {featureRequestId: string};
  };
  'prd/approved': {
    data: {prdId: string; featureRequestId: string};
  };
  'repository/connected': {
    data: {repositoryId: string; installationId: string; owner: string; name: string};
  };
  'pull-request/webhook-received': {
    data: {
      repositoryId: string;
      installationId: string;
      owner: string;
      repo: string;
      pullNumber: number;
      action: 'opened' | 'synchronize' | 'reopened';
    };
  };
  'review/requested': {
    data: {pullRequestId: string; trigger: 'initial' | 're_review'};
  };
  'review/completed': {
    data: {reviewRunId: string; pullRequestId: string; verdict: 'ready' | 'changes_requested'};
  };
  'billing/webhook-received': {
    data: {eventType: string; payload: unknown};
  };
};

export const inngest = new Inngest({
  id: 'shipflow-ai',
  schemas: new EventSchemas().fromRecord<Events>(),
});
