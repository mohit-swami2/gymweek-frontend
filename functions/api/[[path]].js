import { proxyApi } from '../_lib/apiProxy.js';

export const onRequest = ({ request, env }) => proxyApi(request, env);
