routerAdd("GET", "/api/public/webhooks/whatsapp", (c) => {
    let mode = c.queryParam("hub.mode");
    let token = c.queryParam("hub.verify_token");
    let challenge = c.queryParam("hub.challenge");
    if (mode === "subscribe" && (token === "wings_verify_token" || token === "wingscompany")) {
        return c.string(200, challenge);
    }
    return c.string(403, "Forbidden");
});

routerAdd("POST", "/api/public/webhooks/whatsapp", (c) => {
    try {
        let data = $apis.requestInfo(c).data;
        if (!data || !data.entry || !data.entry[0]) return c.json(200, { status: "ok" });

        let entry = data.entry[0];
        let changes = entry.changes ? entry.changes[0] : null;
        if (!changes || !changes.value) return c.json(200, { status: "ok" });

        let val = changes.value;
        if (!val.messages || val.messages.length === 0) return c.json(200, { status: "ok" });

        let msg = val.messages[0];
        let contact = (val.contacts && val.contacts.length > 0) ? val.contacts[0] : null;

        let phoneNum = String(msg.from || "");
        let contactName = (contact && contact.profile && contact.profile.name) ? String(contact.profile.name) : "Lead WhatsApp";
        let bodyText = "";

        if (msg.type === "text" && msg.text) {
            bodyText = String(msg.text.body || "");
        } else if (msg.button) {
            bodyText = String(msg.button.text || "");
        } else if (msg.interactive && msg.interactive.button_reply) {
            bodyText = String(msg.interactive.button_reply.title || "");
        }

        if (!bodyText) return c.json(200, { status: "ignored_empty" });

        let collection = $app.dao().findCollectionByNameOrId("whatsapp_messages");
        let record = new Record(collection);
        
        record.set("phone", phoneNum);
        record.set("name", contactName);
        record.set("message", bodyText);
        record.set("sender", "user");
        record.set("status", "received");
        if (msg.id) record.set("wamid", String(msg.id));

        $app.dao().saveRecord(record);
        console.log("[MENSAGEM REGISTRADA]:", contactName, "-", bodyText);

        return c.json(200, { status: "success" });

    } catch (err) {
        console.error("[Webhook Error]:", err);
        return c.json(200, { status: "error", details: String(err) });
    }
});
