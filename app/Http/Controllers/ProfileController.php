<?php

namespace App\Http\Controllers;

use App\Services\SupabaseService;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show(Request $request, SupabaseService $supabase)
    {
        $user = $request->user();

        $response = $supabase->ensureProfile($user);

        if (!$response->successful()) {
            return response()->json([
                'message' => 'Could not retrieve your profile.',
            ], 502);
        }

        $profile = collect($response->json())->first() ?? [];

        return response()->json([
            'profile' => [
                'username' => $profile['username'] ?? $user->name,
                'avatar_url' => $supabase->publicAvatarUrl(
                    $profile['avatar_path'] ?? null
                ),
            ],
        ]);
    }

    public function updateAvatar(
        Request $request,
        SupabaseService $supabase
    ) {
        $request->validate([
            'avatar' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $user = $request->user();

        if (!$user->profile_uuid) {
            return response()->json([
                'message' => 'Your profile is not configured.',
            ], 400);
        }

        $response = $supabase->uploadAvatar(
            $user,
            $request->file('avatar')
        );

        if (!$response->successful()) {
            \Log::error('Supabase avatar upload failed', [
                'status' => $response->status(),
                'response' => $response->body(),
            ]);

            return response()->json([
                'message' => 'Could not upload your avatar.',
            ], 502);
        }

        $profileData = $supabase->getProfile($user);

        $profile = collect($profileData->json())->first() ?? [];

        return response()->json([
            'message' => 'Avatar updated successfully!',
            'avatar_url' => $supabase->publicAvatarUrl(
                $profile['avatar_path'] ?? null
            ),
        ]);
    }

    public function deleteAvatar(
        Request $request,
        SupabaseService $supabase
    ) {
        $user = $request->user();

        $response = $supabase->removeAvatar($user);

        if (!$response->successful()) {
            return response()->json([
                'message' => 'Could not remove your avatar.',
            ], 502);
        }

        return response()->json([
            'message' => 'Avatar removed successfully!',
        ]);
    }
}
