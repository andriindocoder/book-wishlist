package com.appcentrum.pustakahq.data

import android.content.Context
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File
import java.time.Instant

class BooksRepository(private val context: Context) {
    private val json = Json {
        ignoreUnknownKeys = true
        prettyPrint = true
        encodeDefaults = true
    }

    private val storageFile: File
        get() = File(context.filesDir, "books.json")

    fun loadBooks(): List<Book> {
        if (!storageFile.exists()) return emptyList()
        return try {
            val raw = storageFile.readText()
            json.decodeFromString<List<Book>>(raw)
                .sortedByDescending { it.updatedAt }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveBooks(books: List<Book>) {
        val sorted = books.sortedByDescending { it.updatedAt }
        storageFile.writeText(json.encodeToString(sorted))
    }

    fun exportBackupJson(books: List<Book>): String {
        val payload = BooksBackupJson(
            version = 1,
            exportedAt = Instant.now().toString(),
            books = books
        )
        return json.encodeToString(payload)
    }

    fun parseBackupJson(rawText: String): List<Book>? {
        return try {
            val backup = json.decodeFromString<BooksBackupJson>(rawText)
            backup.books.filter { it.title.isNotBlank() }
        } catch (_: Exception) {
            try {
                json.decodeFromString<List<Book>>(rawText)
                    .filter { it.title.isNotBlank() }
            } catch (_: Exception) {
                null
            }
        }
    }
}
