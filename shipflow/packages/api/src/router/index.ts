import {router} from '../trpc';
import {userRouter} from './user';
import {organizationRouter} from './organization';
import {projectRouter} from './project';
import {chatRouter} from './chat';
import {featureRequestRouter} from './featureRequest';
import {prdRouter} from './prd';
import {taskRouter} from './task';
import {githubRouter} from './github';
import {reviewRouter} from './review';
import {releaseRouter} from './release';
import {billingRouter} from './billing';

export const appRouter = router({
  user: userRouter,
  organization: organizationRouter,
  project: projectRouter,
  chat: chatRouter,
  featureRequest: featureRequestRouter,
  prd: prdRouter,
  task: taskRouter,
  github: githubRouter,
  review: reviewRouter,
  release: releaseRouter,
  billing: billingRouter,
});

export type AppRouter = typeof appRouter;
