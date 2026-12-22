package com.appcentrum.pustakahq.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Book
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ShoppingBag
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.appcentrum.pustakahq.data.BookStatus
import com.appcentrum.pustakahq.ui.theme.PustakaColors

fun statusLabel(status: BookStatus, lang: String): String = when (status) {
    BookStatus.WANT_TO_BUY -> if (lang == "id") "Ingin Dibeli" else "Want to Buy"
    BookStatus.WANT_TO_READ -> if (lang == "id") "Sudah Dibeli" else "Bought · To Read"
    BookStatus.DONE -> if (lang == "id") "Sudah Dibaca" else "Read"
}

@Composable
fun StatusTag(
    status: BookStatus,
    lang: String,
    selected: Boolean = false,
    onClick: (() -> Unit)? = null
) {
    val bg: Color
    val fg: Color
    val border: Color

    if (selected) {
        when (status) {
            BookStatus.WANT_TO_BUY -> {
                bg = PustakaColors.Red
                fg = Color.White
                border = PustakaColors.Red
            }
            BookStatus.WANT_TO_READ -> {
                bg = PustakaColors.SteelBlue
                fg = PustakaColors.Mint
                border = PustakaColors.SteelBlue
            }
            BookStatus.DONE -> {
                bg = PustakaColors.Navy
                fg = PustakaColors.Mint
                border = PustakaColors.Navy
            }
        }
    } else {
        when (status) {
            BookStatus.WANT_TO_BUY -> {
                bg = PustakaColors.Red.copy(alpha = 0.14f)
                fg = PustakaColors.Red
                border = PustakaColors.Red.copy(alpha = 0.4f)
            }
            BookStatus.WANT_TO_READ -> {
                bg = PustakaColors.IceBlue.copy(alpha = 0.5f)
                fg = MaterialTheme.colorScheme.onSurface
                border = PustakaColors.SteelBlue.copy(alpha = 0.45f)
            }
            BookStatus.DONE -> {
                bg = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.10f)
                fg = MaterialTheme.colorScheme.onSurface
                border = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.25f)
            }
        }
    }

    val icon = when (status) {
        BookStatus.WANT_TO_BUY -> Icons.Outlined.ShoppingBag
        BookStatus.WANT_TO_READ -> Icons.Outlined.Book
        BookStatus.DONE -> Icons.Outlined.Check
    }

    val modifier = Modifier
        .clip(CircleShape)
        .background(bg)
        .border(1.dp, border, CircleShape)
        .let { if (onClick != null) it.clickable(onClick = onClick) else it }
        .padding(horizontal = 10.dp, vertical = 5.dp)

    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = fg,
            modifier = Modifier.size(13.dp)
        )
        Text(
            text = statusLabel(status, lang),
            color = fg,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1
        )
    }
}
