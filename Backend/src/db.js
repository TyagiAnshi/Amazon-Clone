import mongoose from 'mongoose'

export const connect = (uri) => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
export const disconnect = () => mongoose.disconnect()
