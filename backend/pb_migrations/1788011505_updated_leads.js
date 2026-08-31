/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("rqiwxny55mhuxlv")

  // remove
  collection.schema.removeField("2dns2s49")

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("rqiwxny55mhuxlv")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "2dns2s49",
    "name": "status",
    "type": "select",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "maxSelect": 1,
      "values": [
        "Sem contato"
      ]
    }
  }))

  return dao.saveCollection(collection)
})
