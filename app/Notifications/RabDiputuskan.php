<?php

namespace App\Notifications;

use App\Models\Anggaran;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Hasil persetujuan RAB untuk Bendahara Unit: disetujui, atau ditolak beserta alasannya.
 */
class RabDiputuskan extends Notification
{
    use Queueable;

    public function __construct(public Anggaran $anggaran) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('RAB '.ucfirst($this->anggaran->status)." - {$this->anggaran->unit->nama}")
            ->greeting('Hasil Persetujuan RAB')
            ->line($this->pesan())
            ->action('Lihat RAB', url('/keuangan/anggaran'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'anggaran_id' => $this->anggaran->id,
            'unit_id' => $this->anggaran->unit_id,
            'unit' => $this->anggaran->unit->nama,
            'kategori' => $this->anggaran->kategori,
            'status' => $this->anggaran->status,
            'message' => $this->pesan(),
        ];
    }

    private function pesan(): string
    {
        $awal = "RAB \"{$this->anggaran->kategori}\" unit {$this->anggaran->unit->nama}";

        return $this->anggaran->status === 'ditolak'
            ? "{$awal} ditolak: {$this->anggaran->alasan_penolakan}"
            : "{$awal} disetujui.";
    }
}
