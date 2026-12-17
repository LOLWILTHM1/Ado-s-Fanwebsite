<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class SupabaseService
{
    private function baseUrl()
    {
        return rtrim(config('services.supabase.url'), '/');
    }

    private function key()
    {
        return config('services.supabase.secret_key');
    }

    private function request()
    {
        return Http::withHeaders([
            'apikey' => $this->key(),
            'Authorization' => 'Bearer ' . $this->key(),
        ])->baseUrl($this->baseUrl() . '/rest/v1');
    }

    public function createProfile($user)
    {
        return $this->request()->post('/profiles', [
            'user_id' => $user->profile_uuid,
            'username' => $user->name,
        ]);
    }

    public function getProfile($user)
    {
        return $this->request()->get('/profiles', [
            'user_id' => 'eq.' . $user->profile_uuid,
            'select' => '*',
        ]);
    }

    public function ensureProfile($user)
    {
        $profile = $this->getProfile($user);

        if (!$profile->successful()) {
            return $profile;
        }

        if (empty($profile->json())) {
            $created = $this->createProfile($user);

            if (!$created->successful()) {
                return $created;
            }

            return $this->getProfile($user);
        }

        return $profile;
    }

    public function uploadAvatar($user, $file)
    {
        $profile = $this->ensureProfile($user);

        if (!$profile->successful()) {
            return $profile;
        }

        $oldPath = $profile->json()[0]['avatar_path'] ?? null;

        $path = $user->profile_uuid . '/' .
            uniqid('', true) . '.' . $file->extension();

        $upload = Http::withHeaders([
            'apikey' => $this->key(),
            'Authorization' => 'Bearer ' . $this->key(),
            'Content-Type' => $file->getMimeType(),
            'x-upsert' => 'true',
        ])
        ->withBody(
            file_get_contents($file->getRealPath()),
            $file->getMimeType()
        )
        ->post(
            $this->baseUrl() .
            '/storage/v1/object/profile-images/' .
            implode('/', array_map('rawurlencode', explode('/', $path)))
        );

        if (!$upload->successful()) {
            return $upload;
        }

        $update = $this->request()
            ->patch('/profiles?user_id=eq.' . $user->profile_uuid, [
                'avatar_path' => $path,
            ]);

        if (!$update->successful()) {
            $this->deleteStorageObject($path);
            return $update;
        }

        if ($oldPath) {
            $this->deleteStorageObject($oldPath);
        }

        return $upload;
    }

    private function deleteStorageObject($path)
    {
        if (!$path) {
            return null;
        }

        return Http::withHeaders([
            'apikey' => $this->key(),
            'Authorization' => 'Bearer ' . $this->key(),
        ])->delete(
            $this->baseUrl() .
            '/storage/v1/object/profile-images/' .
            implode('/', array_map('rawurlencode', explode('/', $path)))
        );
    }

    public function publicAvatarUrl($path)
    {
        if (!$path) {
            return null;
        }

        $encodedPath = implode(
            '/',
            array_map('rawurlencode', explode('/', $path))
        );

        return $this->baseUrl() .
            '/storage/v1/object/public/profile-images/' .
            $encodedPath;
    }

    public function removeAvatar($user)
    {
        $profile = $this->ensureProfile($user);

        if (!$profile->successful()) {
            return $profile;
        }

        $oldPath = $profile->json()[0]['avatar_path'] ?? null;

        $update = $this->request()
            ->patch('/profiles?user_id=eq.' . $user->profile_uuid, [
                'avatar_path' => null,
            ]);

        if (!$update->successful()) {
            return $update;
        }

        if ($oldPath) {
            $this->deleteStorageObject($oldPath);
        }

        return $update;
    }
}
