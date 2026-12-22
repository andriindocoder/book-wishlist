package com.appcentrum.pustakahq.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

object OpenLibraryClient {
    private const val USER_AGENT = "PustakaHQ-Android/1.0 (https://book-wishlist.appcentrum.com)"
    private val json = Json { ignoreUnknownKeys = true }

    suspend fun search(query: String): List<OpenLibrarySearchItem> = withContext(Dispatchers.IO) {
        val trimmed = query.trim()
        if (trimmed.length < 2) return@withContext emptyList()

        val cleanIsbn = trimmed.replace("-", "").replace(" ", "")
        val isIsbn = Regex("^(97[89])?\\d{9}[\\dXx]$").matches(cleanIsbn)
        val param = if (isIsbn) "isbn=${URLEncoder.encode(cleanIsbn, "UTF-8")}"
        else "q=${URLEncoder.encode(trimmed, "UTF-8")}"

        val url = URL(
            "https://openlibrary.org/search.json?$param&fields=key,title,author_name,cover_i,isbn,first_publish_year&limit=8"
        )
        val body = fetchText(url) ?: return@withContext emptyList()
        val root = json.parseToJsonElement(body).jsonObject
        val docs = root["docs"] as? JsonArray ?: return@withContext emptyList()

        docs.mapNotNull { el ->
            val obj = el as? JsonObject ?: return@mapNotNull null
            val key = obj["key"]?.jsonPrimitive?.content ?: return@mapNotNull null
            val title = obj["title"]?.jsonPrimitive?.content?.trim() ?: return@mapNotNull null
            val authors = (obj["author_name"] as? JsonArray)
                ?.mapNotNull { (it as? JsonPrimitive)?.content }
                ?.joinToString(", ")
                ?: ""
            val coverId = obj["cover_i"]?.jsonPrimitive?.intOrNull
            val coverUrl = if (coverId != null) {
                "https://covers.openlibrary.org/b/id/$coverId-M.jpg"
            } else {
                ""
            }
            val isbn = (obj["isbn"] as? JsonArray)
                ?.firstOrNull()
                ?.let { (it as? JsonPrimitive)?.content }
                ?: ""
            val year = obj["first_publish_year"]?.jsonPrimitive?.intOrNull

            OpenLibrarySearchItem(
                key = key,
                title = title,
                author = authors,
                coverUrl = coverUrl,
                isbn = isbn,
                firstPublishYear = year
            )
        }
    }

    suspend fun fetchWorkDescription(workKey: String): Pair<String, String> = withContext(Dispatchers.IO) {
        if (!Regex("^/(works|books)/OL[A-Za-z0-9]+$").matches(workKey)) {
            return@withContext "" to ""
        }
        val body = fetchText(URL("https://openlibrary.org$workKey.json"))
            ?: return@withContext "" to ""
        val obj = json.parseToJsonElement(body).jsonObject
        val descEl = obj["description"]
        val description = when (descEl) {
            is JsonPrimitive -> descEl.content.trim()
            is JsonObject -> descEl["value"]?.jsonPrimitive?.content?.trim() ?: ""
            else -> ""
        }
        val firstCover = obj["covers"]?.jsonArray?.firstOrNull()?.jsonPrimitive?.intOrNull
        val coverUrl = if (firstCover != null && firstCover > 0) {
            "https://covers.openlibrary.org/b/id/$firstCover-L.jpg"
        } else {
            ""
        }
        description to coverUrl
    }

    private fun fetchText(url: URL): String? {
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            setRequestProperty("User-Agent", USER_AGENT)
            setRequestProperty("Accept", "application/json")
            connectTimeout = 8000
            readTimeout = 8000
        }
        return try {
            if (conn.responseCode in 200..299) {
                conn.inputStream.bufferedReader().use { it.readText() }
            } else {
                null
            }
        } catch (_: Exception) {
            null
        } finally {
            conn.disconnect()
        }
    }
}
