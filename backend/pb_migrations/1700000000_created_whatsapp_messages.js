migrate((db) => {
  const snapshot = [
    {
      "name": "whatsapp_messages",
      "type": "base",
      "system": false,
      "schema": [
        { "name": "phone", "type": "text" },
        { "name": "name", "type": "text" },
        { "name": "message", "type": "text" },
        { "name": "sender", "type": "text" },
        { "name": "status", "type": "text" },
        { "name": "wamid", "type": "text" }
      ],
      "listRule": "",
      "viewRule": "",
      "createRule": "",
      "updateRule": "",
      "deleteRule": ""
    }
  ];
  return Dao(db).importCollections(snapshot, false, null);
}, (db) => {
  return null;
})
