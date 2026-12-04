export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Telegram webhook
    if (url.pathname === "/telegram" && request.method === "POST") {
      if (!env.BOT_TOKEN) {
        return new Response("BOT_TOKEN is missing", { status: 500 });
      }

      try {
        const update = await request.json();
        const message = update.message;

        if (message?.text?.startsWith("/start")) {
          const appUrl = url.origin;

          await fetch(
            `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chat_id: message.chat.id,
                text: "به Smart Route AI خوش آمدید. برای ورود به برنامه دکمه زیر را بزنید.",
                reply_markup: {
                  inline_keyboard: [[
                    {
                      text: "🗺️ ورود به Smart Route AI",
                      web_app: { url: appUrl }
                    }
                  ]]
                }
              })
            }
          );
        }

        return new Response("OK");
      } catch {
        return new Response("Webhook error", { status: 400 });
      }
    }

    // Serve the existing application
    return env.ASSETS.fetch(request);
  }
};
