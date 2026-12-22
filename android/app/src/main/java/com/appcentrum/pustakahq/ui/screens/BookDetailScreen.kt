package com.appcentrum.pustakahq.ui.screens

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Star
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.appcentrum.pustakahq.data.BookLanguage
import com.appcentrum.pustakahq.data.BookStatus
import com.appcentrum.pustakahq.data.StoreUtils
import com.appcentrum.pustakahq.ui.BooksViewModel
import com.appcentrum.pustakahq.ui.components.BookCover
import com.appcentrum.pustakahq.ui.components.StatusTag
import com.appcentrum.pustakahq.ui.theme.PustakaColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BookDetailScreen(
    vm: BooksViewModel,
    bookId: String,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val books by vm.books.collectAsState()
    val lang by vm.appLang.collectAsState()
    val book = books.find { it.id == bookId }

    if (book == null) {
        Scaffold { padding ->
            Column(
                modifier = Modifier.fillMaxSize().padding(padding).padding(24.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(if (lang == "id") "Buku tidak ditemukan." else "Book not found.")
                Button(onClick = onBack, modifier = Modifier.padding(top = 12.dp)) {
                    Text(if (lang == "id") "Kembali" else "Back")
                }
            }
        }
        return
    }

    var note by remember(book.id) { mutableStateOf(book.note) }
    var review by remember(book.id) { mutableStateOf(book.review) }
    var priceText by remember(book.id) { mutableStateOf(book.priceIdr?.toString() ?: "") }
    var store by remember(book.id) { mutableStateOf(book.store) }
    var boughtDate by remember(book.id) { mutableStateOf(book.boughtDate) }
    var readDate by remember(book.id) { mutableStateOf(book.readDate) }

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
                title = {},
                actions = {
                    IconButton(onClick = {
                        vm.deleteBook(book.id)
                        onBack()
                    }) {
                        Icon(
                            imageVector = Icons.Outlined.Delete,
                            contentDescription = "Delete",
                            tint = MaterialTheme.colorScheme.error
                        )
                    }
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
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                BookCover(
                    url = book.coverUrl,
                    contentDescription = book.title,
                    modifier = Modifier.width(96.dp).height(144.dp)
                )
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(book.title, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    if (book.author.isNotBlank()) {
                        Text(book.author, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (book.priceIdr != null) {
                        Text(
                            text = listOf(StoreUtils.formatIdr(book.priceIdr), book.store)
                                .filter { it.isNotBlank() }
                                .joinToString(" · "),
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }

            // Status tags
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BookStatus.entries.forEach { st ->
                    StatusTag(
                        status = st,
                        lang = lang,
                        selected = book.status == st,
                        onClick = {
                            val today = StoreUtils.todayDateString()
                            val nextBought = if (st == BookStatus.WANT_TO_READ && boughtDate.isBlank()) today else boughtDate
                            val nextRead = if (st == BookStatus.DONE && readDate.isBlank()) today else readDate
                            boughtDate = nextBought
                            readDate = nextRead
                            vm.updateBook(book.copy(status = st, boughtDate = nextBought, readDate = nextRead))
                        }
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
                    selected = book.language == BookLanguage.ID,
                    onClick = {
                        val next = if (book.language == BookLanguage.ID) BookLanguage.NONE else BookLanguage.ID
                        vm.updateBook(book.copy(language = next))
                    },
                    label = { Text(if (lang == "id") "Indonesia" else "Indonesian") }
                )
                FilterChip(
                    selected = book.language == BookLanguage.EN,
                    onClick = {
                        val next = if (book.language == BookLanguage.EN) BookLanguage.NONE else BookLanguage.EN
                        vm.updateBook(book.copy(language = next))
                    },
                    label = { Text(if (lang == "id") "Inggris" else "English") }
                )
            }

            if (book.description.isNotBlank()) {
                Text(book.description, fontSize = 14.sp)
            }

            // Gramedia & Tokopedia Search Buttons
            Button(
                onClick = {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(StoreUtils.getGramediaSearchUrl(book.title)))
                    context.startActivity(intent)
                },
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) {
                Text(if (lang == "id") "Cek di Gramedia" else "Check on Gramedia")
                Icon(Icons.Outlined.OpenInNew, null, modifier = Modifier.padding(start = 6.dp).size(16.dp))
            }

            OutlinedButton(
                onClick = {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(StoreUtils.getTokopediaSearchUrl(book.title)))
                    context.startActivity(intent)
                },
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth().height(46.dp)
            ) {
                Text(if (lang == "id") "Tidak ada? Cek Tokopedia" else "Not there? Check Tokopedia")
                Icon(Icons.Outlined.OpenInNew, null, modifier = Modifier.padding(start = 6.dp).size(16.dp))
            }

            // Rating & Review for Read books
            if (book.status == BookStatus.DONE) {
                Text(
                    text = if (lang == "id") "Ulasan Anda" else "Your Review",
                    fontWeight = FontWeight.SemiBold
                )
                Row {
                    (1..5).forEach { star ->
                        val active = book.rating != null && star <= book.rating
                        IconButton(onClick = {
                            val nextRating = if (book.rating == star) null else star
                            vm.updateBook(book.copy(rating = nextRating))
                        }) {
                            Icon(
                                imageVector = if (active) Icons.Outlined.Star else Icons.Outlined.StarOutline,
                                contentDescription = "$star / 5",
                                tint = if (active) PustakaColors.Red else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
                OutlinedTextField(
                    value = review,
                    onValueChange = { review = it },
                    label = { Text(if (lang == "id") "Ulasan" else "Review") },
                    minLines = 3,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // Dates
            if (book.status == BookStatus.WANT_TO_READ || book.status == BookStatus.DONE || boughtDate.isNotBlank() || readDate.isNotBlank()) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = boughtDate,
                        onValueChange = { boughtDate = it },
                        label = { Text(if (lang == "id") "Tanggal beli (YYYY-MM-DD)" else "Bought date") },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    )
                    if (book.status == BookStatus.DONE || readDate.isNotBlank()) {
                        OutlinedTextField(
                            value = readDate,
                            onValueChange = { readDate = it },
                            label = { Text(if (lang == "id") "Tanggal baca (YYYY-MM-DD)" else "Read date") },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            // Price & Store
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

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text(if (lang == "id") "Catatan" else "Note") },
                minLines = 2,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = {
                    val parsedPrice = priceText.filter { it.isDigit() }.toLongOrNull()
                    vm.updateBook(
                        book.copy(
                            note = note.trim(),
                            review = review.trim(),
                            priceIdr = parsedPrice,
                            store = store.trim(),
                            priceDate = if (parsedPrice != null && book.priceDate.isBlank()) StoreUtils.todayDateString() else book.priceDate,
                            boughtDate = boughtDate.trim(),
                            readDate = readDate.trim()
                        )
                    )
                    Toast.makeText(
                        context,
                        if (lang == "id") "Tersimpan" else "Saved",
                        Toast.LENGTH_SHORT
                    ).show()
                },
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) {
                Text(
                    text = if (lang == "id") "Simpan perubahan" else "Save changes",
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
    }
}
