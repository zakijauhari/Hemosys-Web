import {
  handleRateLimitRequest,
  type RateLimiterEnv,
} from './handler'

export default {
  fetch: handleRateLimitRequest,
} satisfies ExportedHandler<RateLimiterEnv>
