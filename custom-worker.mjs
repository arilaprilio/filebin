import openNextWorker, {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge };

const worker = {
  fetch: openNextWorker.fetch,

  async scheduled(controller, env, ctx) {
    const secret = env?.CRON_SECRET?.trim();
    if (!secret) {
      console.error("Cron skipped: CRON_SECRET is not configured.");
      return;
    }

    const req = new Request("https://internal.local/api/cron", {
      method: "GET",
      headers: { Authorization: `Bearer ${secret}` },
    });

    const task = (async () => {
      const res = await openNextWorker.fetch(req, env, ctx);
      const body = await res.text();
      if (!res.ok) {
        console.error(`Cron failed (${res.status}): ${body}`);
      } else {
        console.log(`Cron ok (${controller?.cron || "manual"}): ${body}`);
      }
    })();

    ctx.waitUntil(task);
    await task;
  },
};

export default worker;
