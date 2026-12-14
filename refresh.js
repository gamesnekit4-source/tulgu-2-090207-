const { getStore } = require('@netlify/blobs')
const scheduleHandler = require('./schedule.js').handler
exports.handler = async () => {
  const response = await scheduleHandler()
  if (response.statusCode !== 200) throw new Error('TulGU refresh failed')
  const state = JSON.parse(response.body)
  if (state.failed) throw new Error('TulGU returned cached data, keeping previous snapshot')
  await getStore('tulgu-schedule').setJSON('last.json', state)
  console.log('TulGU schedule cache updated', state.updated)
}
exports.config = { schedule: '*/15 * * * *' }
