<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use Illuminate\Support\Str;
use App\Services\SupabaseService;

class AuthController extends Controller
{
    public function register(
        Request $request,
        SupabaseService $supabase
    ) {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'profile_uuid' => (string) Str::uuid(),
        ]);

        $profileResponse = $supabase->ensureProfile($user);

        if (!$profileResponse->successful()) {
            \Log::error('Supabase profile creation failed', [
                'status' => $profileResponse->status(),
                'response' => $profileResponse->body(),
            ]);

            $user->delete();

            return response()->json([
                'message' => 'Could not create your profile. Please try again.',
            ], 502);
        }

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Registration successful!',
            'user' => $user->only(
                'id',
                'name',
                'email',
                'profile_uuid'
            ),
            'csrf_token' => csrf_token(),
        ], 201);
    }

    public function login(
        Request $request,
        SupabaseService $supabase
    ) {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if (!Auth::attempt($credentials)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        $request->session()->regenerate();

        $user = Auth::user();

        if (!$user->profile_uuid) {
            $user->profile_uuid = (string) Str::uuid();
            $user->save();
        }

        $profileResponse = $supabase->ensureProfile($user);

        if (!$profileResponse->successful()) {
            \Log::error('Supabase profile retrieval failed', [
                'status' => $profileResponse->status(),
                'response' => $profileResponse->body(),
            ]);
        }

        $profile = $profileResponse->successful()
            ? ($profileResponse->json()[0] ?? [])
            : [];

        return response()->json([
            'message' => 'Login successful!',
            'user' => array_merge(
                $user->only('id', 'name', 'email', 'profile_uuid'),
                [
                    'avatar_url' => $supabase->publicAvatarUrl(
                        $profile['avatar_path'] ?? null
                    ),
                ]
            ),
            'csrf_token' => csrf_token(),
        ]);
    }

    public function logout(Request $request)
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logged out successfully!',
            'csrf_token' => csrf_token(),
        ]);
    }

    public function user(SupabaseService $supabase)
    {
        $user = Auth::user();

        $profile = null;

        if ($user) {
            if (!$user->profile_uuid) {
                $user->profile_uuid = (string) Str::uuid();
                $user->save();
            }

            $response = $supabase->ensureProfile($user);

            if ($response->successful()) {
                $profile = $response->json()[0] ?? [];
            }
        }

        return response()->json([
            'user' => $user
                ? array_merge(
                    $user->only('id', 'name', 'email', 'profile_uuid'),
                    [
                        'avatar_url' => $supabase->publicAvatarUrl(
                            $profile['avatar_path'] ?? null
                        ),
                    ]
                )
                : null,
            'csrf_token' => csrf_token(),
        ]);
    }
}
