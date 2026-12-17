<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\AuthController;

Route::get('/debug-session', function (\Illuminate\Http\Request $request) {
    $request->session()->put('hits', $request->session()->get('hits', 0) + 1);
    return response()->json([
        'hits'    => $request->session()->get('hits'),   // should be 1, 2, 3... on refresh
        'driver'  => config('session.driver'),
        'secure'  => config('session.secure'),
        'domain'  => config('session.domain'),
        'app_url' => config('app.url'),
        'https'   => $request->isSecure(),
        'host'    => $request->getHost(),
    ]);
});
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/logout', [AuthController::class, 'logout']);
Route::get('/auth/user', [AuthController::class, 'user']);
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar']);
    Route::delete('/profile/avatar', [ProfileController::class, 'deleteAvatar']);
});

Route::view('/', 'ado');
