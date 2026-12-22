package com.appcentrum.pustakahq

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.appcentrum.pustakahq.ui.BooksViewModel
import com.appcentrum.pustakahq.ui.screens.AddBookScreen
import com.appcentrum.pustakahq.ui.screens.BookDetailScreen
import com.appcentrum.pustakahq.ui.screens.MyBooksScreen
import com.appcentrum.pustakahq.ui.theme.PustakaHQTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val vm: BooksViewModel = viewModel()
            val darkMode by vm.darkMode.collectAsState()

            PustakaHQTheme(darkTheme = darkMode) {
                val navController = rememberNavController()
                NavHost(
                    navController = navController,
                    startDestination = "books"
                ) {
                    composable("books") {
                        MyBooksScreen(
                            vm = vm,
                            onAddClick = { navController.navigate("add") },
                            onBookClick = { id -> navController.navigate("detail/$id") }
                        )
                    }
                    composable("add") {
                        AddBookScreen(
                            vm = vm,
                            onBack = { navController.popBackStack() }
                        )
                    }
                    composable(
                        route = "detail/{bookId}",
                        arguments = listOf(navArgument("bookId") { type = NavType.StringType })
                    ) { backStackEntry ->
                        val bookId = backStackEntry.arguments?.getString("bookId") ?: ""
                        BookDetailScreen(
                            vm = vm,
                            bookId = bookId,
                            onBack = { navController.popBackStack() }
                        )
                    }
                }
            }
        }
    }
}
