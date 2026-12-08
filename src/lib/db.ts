import Dexie from "dexie"

export const db = new Dexie("commerce-os-dashboard")

db.version(1).stores({})
