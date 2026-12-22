package com.appcentrum.pustakahq.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import com.appcentrum.pustakahq.data.Book
import com.appcentrum.pustakahq.data.BookLanguage
import com.appcentrum.pustakahq.data.BookStatus
import com.appcentrum.pustakahq.data.BooksRepository
import com.appcentrum.pustakahq.data.StoreUtils
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.time.Instant
import java.util.UUID

class BooksViewModel(application: Application) : AndroidViewModel(application) {
    private val repo = BooksRepository(application)
    private val prefs = application.getSharedPreferences("pustakahq_prefs", Context.MODE_PRIVATE)

    private val _books = MutableStateFlow(repo.loadBooks())
    val books: StateFlow<List<Book>> = _books.asStateFlow()

    private val _darkMode = MutableStateFlow(prefs.getBoolean("dark_mode", false))
    val darkMode: StateFlow<Boolean> = _darkMode.asStateFlow()

    private val _appLang = MutableStateFlow(prefs.getString("app_lang", "en") ?: "en")
    val appLang: StateFlow<String> = _appLang.asStateFlow()

    fun toggleDarkMode() {
        val next = !_darkMode.value
        _darkMode.value = next
        prefs.edit().putBoolean("dark_mode", next).apply()
    }

    fun toggleLanguage() {
        val next = if (_appLang.value == "en") "id" else "en"
        _appLang.value = next
        prefs.edit().putString("app_lang", next).apply()
    }

    fun getBook(id: String): Book? = _books.value.find { it.id == id }

    fun addBook(
        title: String,
        author: String,
        description: String,
        coverUrl: String,
        isbn: String,
        openLibraryKey: String,
        language: BookLanguage,
        status: BookStatus,
        note: String,
        priceIdr: Long?,
        store: String
    ) {
        val now = Instant.now().toString()
        val today = StoreUtils.todayDateString()
        val book = Book(
            id = UUID.randomUUID().toString(),
            title = title.trim(),
            author = author.trim(),
            description = description.trim(),
            coverUrl = coverUrl.trim(),
            isbn = isbn.trim(),
            openLibraryKey = openLibraryKey.trim(),
            language = language,
            status = status,
            note = note.trim(),
            priceIdr = priceIdr,
            store = store.trim(),
            priceDate = if (priceIdr != null) today else "",
            boughtDate = if (status == BookStatus.WANT_TO_READ || status == BookStatus.DONE) today else "",
            readDate = if (status == BookStatus.DONE) today else "",
            createdAt = now,
            updatedAt = now
        )
        val updated = listOf(book) + _books.value
        _books.value = updated
        repo.saveBooks(updated)
    }

    fun updateBook(updatedBook: Book) {
        val stamped = updatedBook.copy(updatedAt = Instant.now().toString())
        val next = _books.value.map { if (it.id == stamped.id) stamped else it }
            .sortedByDescending { it.updatedAt }
        _books.value = next
        repo.saveBooks(next)
    }

    fun cycleStatus(id: String) {
        val current = getBook(id) ?: return
        val nextStatus = current.status.next()
        val today = StoreUtils.todayDateString()
        updateBook(
            current.copy(
                status = nextStatus,
                boughtDate = if (nextStatus == BookStatus.WANT_TO_READ && current.boughtDate.isBlank()) today else current.boughtDate,
                readDate = if (nextStatus == BookStatus.DONE && current.readDate.isBlank()) today else current.readDate
            )
        )
    }

    fun deleteBook(id: String) {
        val next = _books.value.filterNot { it.id == id }
        _books.value = next
        repo.saveBooks(next)
    }

    fun exportJson(): String = repo.exportBackupJson(_books.value)

    fun importJson(rawText: String): Int? {
        val imported = repo.parseBackupJson(rawText) ?: return null
        val map = _books.value.associateBy { it.id }.toMutableMap()
        imported.forEach { map[it.id] = it }
        val merged = map.values.sortedByDescending { it.updatedAt }
        _books.value = merged
        repo.saveBooks(merged)
        return imported.size
    }
}
