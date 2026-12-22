package com.appcentrum.pustakahq.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object PustakaColors {
    val Red = Color(0xFFE63946)
    val Mint = Color(0xFFF1FAEE)
    val IceBlue = Color(0xFFA8DADC)
    val SteelBlue = Color(0xFF457B9D)
    val Navy = Color(0xFF1D3557)
    val DeepNavy = Color(0xFF0F1D30)
    val CardLight = Color(0xFFFFFFFF)
    val CardLowLight = Color(0xFFE7F4E8)
    val CardDark = Color(0xFF15263F)
    val CardLowDark = Color(0xFF1D3557)
}

private val LightColors = lightColorScheme(
    primary = PustakaColors.Navy,
    onPrimary = PustakaColors.Mint,
    secondary = PustakaColors.SteelBlue,
    onSecondary = PustakaColors.Mint,
    secondaryContainer = PustakaColors.IceBlue,
    onSecondaryContainer = PustakaColors.Navy,
    tertiary = PustakaColors.Red,
    onTertiary = Color.White,
    background = PustakaColors.Mint,
    onBackground = PustakaColors.Navy,
    surface = PustakaColors.Mint,
    onSurface = PustakaColors.Navy,
    surfaceVariant = PustakaColors.CardLowLight,
    onSurfaceVariant = PustakaColors.SteelBlue,
    outline = PustakaColors.IceBlue,
    error = PustakaColors.Red
)

private val DarkColors = darkColorScheme(
    primary = PustakaColors.IceBlue,
    onPrimary = PustakaColors.Navy,
    secondary = PustakaColors.SteelBlue,
    onSecondary = PustakaColors.Mint,
    secondaryContainer = Color(0xFF2B4E72),
    onSecondaryContainer = PustakaColors.Mint,
    tertiary = PustakaColors.Red,
    onTertiary = Color.White,
    background = PustakaColors.DeepNavy,
    onBackground = PustakaColors.Mint,
    surface = PustakaColors.DeepNavy,
    onSurface = PustakaColors.Mint,
    surfaceVariant = PustakaColors.CardLowDark,
    onSurfaceVariant = PustakaColors.IceBlue,
    outline = Color(0xFF365B82),
    error = Color(0xFFFF7582)
)

@Composable
fun PustakaHQTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
