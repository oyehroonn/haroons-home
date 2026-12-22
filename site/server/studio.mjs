/**
 * Work board, gallery photos and moderated endorsements.
 * Edited from /terminal, read by the public site. Lives in the same SQLite file as the visit log.
 */
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

const NOTE_KINDS = ['parch', 'note', 'index']
const PLACES = ['board', 'desk', 'done']
const STICKY_COLOURS = ['#FFE88A', '#FFB7C9', '#B9F0D2', '#BFE0FF']
const MAX_PHOTO_BYTES = 10 * 1024 * 1024

function newId() {
  return randomBytes(6).toString('hex')
}

function cleanText(value, maxLength) {
  if (value === null || value === undefined) return ''
  return String(value).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, maxLength)
}

/** Looks at the first bytes of an upload and tells us what image it really is. */
export function imageKind(buffer) {
  if (buffer.length < 12) return null
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg'
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'png'
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  if (buffer.toString('ascii', 0, 4) === 'GIF8') return 'gif'
  return null
}

export function openStudio(dbFile, uploadDir) {
  mkdirSync(uploadDir, { recursive: true })
  const db = new DatabaseSync(dbFile)
  db.exec(`
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS studio_notes(
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
      color TEXT, scrawl TEXT, place TEXT NOT NULL, pos INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS studio_photos(
      id TEXT PRIMARY KEY, file TEXT NOT NULL, caption TEXT, pos INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS endorsements(
      id TEXT PRIMARY KEY, name TEXT NOT NULL, position TEXT NOT NULL, message TEXT NOT NULL,
      created INTEGER NOT NULL, approved INTEGER, author_hash TEXT
    );
    CREATE INDEX IF NOT EXISTS endorsements_approved ON endorsements(approved);
  `)

  const selectNotes = db.prepare(`SELECT * FROM studio_notes ORDER BY place, pos, created`)
  const selectNotesIn = db.prepare(`SELECT * FROM studio_notes WHERE place=? ORDER BY pos, created`)
  const selectNote = db.prepare(`SELECT * FROM studio_notes WHERE id=?`)
  const insertNote = db.prepare(`INSERT INTO studio_notes(id,kind,title,body,color,scrawl,place,pos,created) VALUES(?,?,?,?,?,?,?,?,?)`)
  const updateNote = db.prepare(`UPDATE studio_notes SET kind=?, title=?, body=?, color=?, scrawl=? WHERE id=?`)
  const placeNote = db.prepare(`UPDATE studio_notes SET place=?, pos=? WHERE id=?`)
  const deleteNote = db.prepare(`DELETE FROM studio_notes WHERE id=?`)
  const nextPos = db.prepare(`SELECT COALESCE(MAX(pos),-1)+1 AS pos FROM studio_notes WHERE place=?`)

  const selectPhotos = db.prepare(`SELECT * FROM studio_photos ORDER BY pos, created`)
  const selectPhoto = db.prepare(`SELECT * FROM studio_photos WHERE id=?`)
  const insertPhoto = db.prepare(`INSERT INTO studio_photos(id,file,caption,pos,created) VALUES(?,?,?,?,?)`)
  const captionPhoto = db.prepare(`UPDATE studio_photos SET caption=? WHERE id=?`)
  const positionPhoto = db.prepare(`UPDATE studio_photos SET pos=? WHERE id=?`)
  const deletePhoto = db.prepare(`DELETE FROM studio_photos WHERE id=?`)
  const nextPhotoPos = db.prepare(`SELECT COALESCE(MAX(pos),-1)+1 AS pos FROM studio_photos`)

  // Only the author can preview a pending note. Drop that association on publication.
  const visibleEndorsements = db.prepare(`
    SELECT id, name, position, message, approved IS NULL AS pending
    FROM endorsements WHERE approved IS NOT NULL OR author_hash=?
    ORDER BY pending DESC, approved DESC, created DESC`)
  const reviewEndorsements = db.prepare(`
    SELECT id, name, position, message, created, approved FROM endorsements
    ORDER BY approved IS NULL DESC, created DESC`)
  const countPending = db.prepare('SELECT count(*) AS n FROM endorsements WHERE approved IS NULL')
  const insertEndorsement = db.prepare(`
    INSERT INTO endorsements (id,name,position,message,created,author_hash)
    VALUES (?,?,?,?,?,?)`)
  const approve = db.prepare('UPDATE endorsements SET approved=?, author_hash=NULL WHERE id=? AND approved IS NULL')
  const remove = db.prepare('DELETE FROM endorsements WHERE id=?')

  function noteFromRow(row) {
    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      lines: row.body ? row.body.split('\n') : [],
      color: row.color || null,
      scrawl: row.scrawl || null,
      place: row.place,
      pos: row.pos,
      created: row.created,
    }
  }

  function photoFromRow(row) {
    return { id: row.id, src: '/u/' + row.file, caption: row.caption || '', pos: row.pos, created: row.created }
  }

  /** Validates what the admin typed and returns the columns to store, or an error string. */
  function noteFields(input) {
    const kind = NOTE_KINDS.includes(input.kind) ? input.kind : 'parch'
    const title = cleanText(input.title, 60)
    if (!title) return { error: 'A note needs a title.' }
    const lines = Array.isArray(input.lines) ? input.lines : String(input.lines || '').split('\n')
    const body = lines
      .map(line => cleanText(line, 80))
      .filter(Boolean)
      .slice(0, 6)
      .join('\n')
    const color = kind === 'note' ? (STICKY_COLOURS.includes(input.color) ? input.color : STICKY_COLOURS[0]) : null
    const scrawl = kind === 'parch' ? cleanText(input.scrawl, 30) || null : null
    return { kind, title, body, color, scrawl }
  }

  /** Renumbers one column so positions stay 0,1,2… after a move or delete. */
  function compact(place) {
    const rows = selectNotesIn.all(place)
    rows.forEach((row, index) => placeNote.run(place, index, row.id))
  }

  return {
    visibleEndorsements(authorHash) {
      return visibleEndorsements.all(authorHash).map(row => ({ ...row, pending: !!row.pending }))
    },

    submitEndorsement(input, authorHash) {
      const field = key => typeof input?.[key] === 'string' ? cleanText(input[key], 1201) : ''
      const name = field('name').replace(/\s+/g, ' ')
      const position = field('position').replace(/\s+/g, ' ')
      const message = field('message')
      if (!name || !position || !message) return { error: 'Please include your name, position and a note.' }
      if (name.length > 80 || position.length > 120 || message.length > 1200) {
        return { error: 'Use up to 80 characters for your name, 120 for your position and 1,200 for your note.' }
      }
      const id = newId()
      insertEndorsement.run(id, name, position, message, Date.now(), authorHash)
      return { id, name, position, message, pending: true }
    },

    pendingCount: () => countPending.get().n,
    allEndorsements: () => reviewEndorsements.all(),
    approveEndorsement: id => approve.run(Date.now(), id).changes === 1,
    removeEndorsement: id => remove.run(id).changes === 1,

    /** What the public site reads: pinned notes, the desk queue and the gallery. */
    publicView() {
      const notes = selectNotes.all().map(noteFromRow)
      return {
        board: notes.filter(note => note.place === 'board'),
        desk: notes.filter(note => note.place === 'desk'),
        photos: selectPhotos.all().map(photoFromRow),
      }
    },

    allNotes() {
      return selectNotes.all().map(noteFromRow)
    },

    addNote(input) {
      const fields = noteFields(input)
      if (fields.error) return fields
      const place = PLACES.includes(input.place) ? input.place : 'desk'
      const id = newId()
      insertNote.run(id, fields.kind, fields.title, fields.body, fields.color, fields.scrawl, place, nextPos.get(place).pos, Date.now())
      return noteFromRow(selectNote.get(id))
    },

    editNote(id, input) {
      if (!selectNote.get(id)) return { error: 'No such note.' }
      const fields = noteFields(input)
      if (fields.error) return fields
      updateNote.run(fields.kind, fields.title, fields.body, fields.color, fields.scrawl, id)
      return noteFromRow(selectNote.get(id))
    },

    /** Moves a note to another column, or to a new position inside its column. */
    moveNote(id, place, pos) {
      const row = selectNote.get(id)
      if (!row) return { error: 'No such note.' }
      const target = PLACES.includes(place) ? place : row.place
      const siblings = selectNotesIn.all(target).filter(other => other.id !== id)
      const index = Math.max(0, Math.min(siblings.length, Number.isInteger(pos) ? pos : siblings.length))
      siblings.splice(index, 0, row)
      siblings.forEach((sibling, i) => placeNote.run(target, i, sibling.id))
      if (target !== row.place) compact(row.place)
      return noteFromRow(selectNote.get(id))
    },

    removeNote(id) {
      const row = selectNote.get(id)
      if (!row) return { error: 'No such note.' }
      deleteNote.run(id)
      compact(row.place)
      return { ok: true }
    },

    allPhotos() {
      return selectPhotos.all().map(photoFromRow)
    },

    /** Stores an uploaded image after checking that it really is one. */
    addPhoto(buffer, caption) {
      if (buffer.length > MAX_PHOTO_BYTES) return { error: 'Keep photos under 10 MB.' }
      const kind = imageKind(buffer)
      if (!kind) return { error: 'Only JPEG, PNG, WebP or GIF.' }
      const id = newId()
      const file = id + '.' + kind
      writeFileSync(join(uploadDir, file), buffer)
      insertPhoto.run(id, file, cleanText(caption, 60) || null, nextPhotoPos.get().pos, Date.now())
      return photoFromRow(selectPhoto.get(id))
    },

    editPhoto(id, caption) {
      if (!selectPhoto.get(id)) return { error: 'No such photo.' }
      captionPhoto.run(cleanText(caption, 60) || null, id)
      return photoFromRow(selectPhoto.get(id))
    },

    movePhoto(id, pos) {
      const row = selectPhoto.get(id)
      if (!row) return { error: 'No such photo.' }
      const others = selectPhotos.all().filter(other => other.id !== id)
      const index = Math.max(0, Math.min(others.length, Number.isInteger(pos) ? pos : others.length))
      others.splice(index, 0, row)
      others.forEach((photo, i) => positionPhoto.run(i, photo.id))
      return photoFromRow(selectPhoto.get(id))
    },

    removePhoto(id) {
      const row = selectPhoto.get(id)
      if (!row) return { error: 'No such photo.' }
      deletePhoto.run(id)
      try {
        unlinkSync(join(uploadDir, row.file))
      } catch {
        // the file was already gone; the row is what matters
      }
      return { ok: true }
    },
  }
}
