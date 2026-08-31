migrate((db) => {
  const dao = new Dao(db);
  const collection = dao.findCollectionByNameOrId("whatsapp_messages");
  collection.listRule = "";
  collection.viewRule = "";
  collection.createRule = "";
  collection.updateRule = "";
  return dao.saveCollection(collection);
}, (db) => null)
