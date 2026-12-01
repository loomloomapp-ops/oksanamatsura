/**
 * Lead table for oksanamatsura site. Paste into the sheet: Extensions → Apps Script, replace everything, save.
 * Then Deploy → New deployment → type "Web app", execute as "Me", who has access "Anyone" → Deploy, and send the
 * web app URL (ends with /exec) together with the SECRET below to whoever manages the site.
 *
 * Every lead lands on the "Wszystkie zgłoszenia" tab. A lead booked from an expert's profile also lands on a tab named
 * after that expert, created on the first lead. Change SECRET to any long random word before deploying.
 */
const SECRET = 'ZMIEN-NA-DLUGIE-HASLO'
const ALL = 'Wszystkie zgłoszenia'

function doPost(e) {
  const data = JSON.parse(e.postData.contents)
  if (data.secret !== SECRET) return reply({ ok: false })
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet()
    append(book, ALL, data)
    if (data.expert) append(book, data.expert, data)
  } finally {
    lock.releaseLock()
  }
  return reply({ ok: true })
}

function append(book, name, data) {
  const sheet = book.getSheetByName(name) || book.insertSheet(name)
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(data.headers)
    sheet.setFrozenRows(1)
    sheet.getRange(1, 1, 1, data.headers.length).setFontWeight('bold')
  }
  // A visitor's answer starting with = + - @ is stored as text, never run as a formula.
  sheet.appendRow(data.values.map((v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v)))
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON)
}
