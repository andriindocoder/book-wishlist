package com.appcentrum.pustakahq.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import java.net.URLEncoder
import java.text.NumberFormat
import java.time.LocalDate
import java.util.Locale

@Serializable
enum class BookStatus {
    @SerialName("want_to_buy")
    WANT_TO_BUY,

    @SerialName("want_to_read")
    WANT_TO_READ,

    @SerialName("done")
    DONE;

    fun next(): BookStatus = when (this) {
        WANT_TO_BUY -> WANT_TO_READ
        WANT_TO_READ -> DONE
        DONE -> WANT_TO_BUY
    }
}

@Serializable
enum class BookLanguage {
    @SerialName("")
    NONE,

    @SerialName("id")
    ID,

    @SerialName("en")
    EN
}

@Serializable
data class Book(
    val id: String,
    val title: String,
    val author: String = "",
    val description: String = "",
    val coverUrl: String = "",
    val isbn: String = "",
    val openLibraryKey: String = "",
    val language: BookLanguage = BookLanguage.NONE,
    val status: BookStatus = BookStatus.WANT_TO_BUY,
    val note: String = "",
    val rating: Int? = null,
    val review: String = "",
    val boughtDate: String = "",
    val readDate: String = "",
    val priceIdr: Long? = null,
    val store: String = "",
    val priceDate: String = "",
    val createdAt: String = "",
    val updatedAt: String = ""
)

data class OpenLibrarySearchItem(
    val key: String,
    val title: String,
    val author: String,
    val coverUrl: String,
    val isbn: String,
    val firstPublishYear: Int? = null
)

@Serializable
data class BooksBackupJson(
    val version: Int = 1,
    val exportedAt: String,
    val books: List<Book>
)

object StoreUtils {
    fun getGramediaSearchUrl(title: String): String {
        val q = URLEncoder.encode(title.trim(), "UTF-8")
        return "https://www.gramedia.com/search?q=$q"
    }

    fun getTokopediaSearchUrl(title: String): String {
        val q = URLEncoder.encode(title.trim(), "UTF-8")
        return "https://www.tokopedia.com/search?st=product&q=$q"
    }

    fun formatIdr(amount: Long?): String {
        if (amount == null || amount < 0) return ""
        val nf = NumberFormat.getIntegerInstance(Locale("id", "ID"))
        return "Rp ${nf.format(amount)}"
    }

    fun todayDateString(): String = LocalDate.now().toString()
}
