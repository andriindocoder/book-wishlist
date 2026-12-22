package com.appcentrum.pustakahq.ui.screens

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.appcentrum.pustakahq.data.BookLanguage
import com.appcentrum.pustakahq.data.BookStatus
import com.appcentrum.pustakahq.data.OpenLibraryClient
import com.appcentrum.pustakahq.data.OpenLibrarySearchItem
import com.appcentrum.pustakahq.ui.BooksViewModel
import com.appcentrum.pustakahq.ui.components.BookCover
import com.appcentrum.pustakahq.ui.components.StatusTag
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddBookScreen(
    vm: BooksViewModel,
    onBack: () -> Unit
) {
    val lang by vm.appLang.collectAsState()
    val scope = rememberCoroutineScope()

    var searchQuery by remember { mutableStateOf("") }
    var searching by remember { mutableStateOf(false) }
    var results by remember { mutableStateOf<List<OpenLibrarySearchItem>>(emptyList()) }

    var title by remember { mutableStateOf("") }
    var author by remember { mutableStateOf("") }
    var coverUrl by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var isbn by remember { mutableStateOf("") }
    var olKey by remember { mutableStateOf("") }
    var status by remember { mutableStateOf(BookStatus.WANT_TO_BUY) }
    var bookLang by remember { mutableStateOf(BookLanguage.NONE) }
    var note by remember { mutableStateOf("") }
    var priceText by remember { mutableStateOf("") }
    var store by remember { mutableStateOf("") }
    var showTitleError by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background
                ),
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
                    }
                },
                title = {
                    Text(
                        text = if (lang == "id") "Tambah Buku" else "Add Book",
                        fontWeight = FontWeight.Bold
                    )
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Open Library Search
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    singleLine = true,
                    placeholder = {
                        Text(if (lang == "id") "Judul atau ISBN..." else "Title or ISBN...")
                    },
                    leadingIcon = { Icon(Icons.Outlined.Search, null) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f)
                )
                Button(
                    onClick = {
                        if (searchQuery.isBlank()) return@Button
                        scope.launch {
                            searching = true
                            results = OpenLibraryClient.search(searchQuery)
                            searching = false
                        }
                    },
                    enabled = !searching,
                    modifier = Modifier.height(52.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    if (searching) {
                        CircularProgressIndicator(strokeWidth = 2.dp)
                    } else {
                        Text(if (lang == "id") "Cari" else "Search")
                    }
                }
            }

            if (results.isNotEmpty()) {
                results.forEach { item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                            .clickable {
                                title = item.title
                                author = item.author
                                coverUrl = item.coverUrl
                                isbn = item.isbn
                                olKey = item.key
                                showTitleError = false
                                results = emptyList()
                                scope.launch {
                                    val (desc, hiResCover) = OpenLibraryClient.fetchWorkDescription(item.key)
                                    if (desc.isNotBlank()) description = desc
                                    if (coverUrl.isBlank() && hiResCover.isNotBlank()) coverUrl = hiResCover
                                }
                            }
                            .padding(10.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        BookCover(
                            url = item.coverUrl,
                            contentDescription = item.title,
                            modifier = Modifier.width(40.dp).height(58.dp)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                            if (item.author.isNotBlank()) {
                                Text(item.author, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }

            // Status pills
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BookStatus.entries.forEach { st ->
                    StatusTag(
                        status = st,
                        lang = lang,
                        selected = status == st,
                        onClick = { status = st }
                    )
                }
            }

            // Edition language
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (lang == "id") "Bahasa buku:" else "Book language:",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                FilterChip(
                    selected = bookLang == BookLanguage.ID,
                    onClick = { bookLang = if (bookLang == BookLanguage.ID) BookLanguage.NONE else BookLanguage.ID },
                    label = { Text(if (lang == "id") "Indonesia" else "Indonesian") }
                )
                FilterChip(
                    selected = bookLang == BookLanguage.EN,
                    onClick = { bookLang = if (bookLang == BookLanguage.EN) BookLanguage.NONE else BookLanguage.EN },
                    label = { Text(if (lang == "id") "Inggris" else "English") }
                )
            }

            OutlinedTextField(
                value = title,
                onValueChange = {
                    title = it
                    if (it.isNotBlank()) showTitleError = false
                },
                label = { Text(if (lang == "id") "Judul *" else "Title *") },
                isError = showTitleError,
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = author,
                onValueChange = { author = it },
                label = { Text(if (lang == "id") "Penulis" else "Author") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = coverUrl,
                onValueChange = { coverUrl = it },
                label = { Text(if (lang == "id") "Tautan gambar sampul" else "Cover image link") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text(if (lang == "id") "Deskripsi" else "Description") },
                minLines = 3,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text(if (lang == "id") "Catatan" else "Note") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = priceText,
                    onValueChange = { priceText = it },
                    label = { Text(if (lang == "id") "Harga (IDR)" else "Price (IDR)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = store,
                    onValueChange = { store = it },
                    label = { Text(if (lang == "id") "Toko" else "Store") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f)
                )
            }

            Button(
                onClick = {
                    if (title.isBlank()) {
                        showTitleError = true
                        return@Button
                    }
                    val parsedPrice = priceText.filter { it.isDigit() }.toLongOrNull()
                    vm.addBook(
                        title = title,
                        author = author,
                        description = description,
                        coverUrl = coverUrl,
                        isbn = isbn,
                        openLibraryKey = olKey,
                        language = bookLang,
                        status = status,
                        note = note,
                        priceIdr = parsedPrice,
                        store = store
                    )
                    onBack()
                },
                shape = CircleShape,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                Text(
                    text = if (lang == "id") "Simpan buku" else "Save book",
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
    }
}
