// Readable order number; not a secret, so Math.random is fine
export const newOrderId = () => `OD${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`.toUpperCase()
