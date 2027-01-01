<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Http\Resources\HutangVendorResource;
use App\Http\Resources\TagihanSiswaResource;
use App\Models\HutangVendor;
use App\Models\Karyawan;
use App\Models\Penggajian;
use App\Models\Siswa;
use App\Models\TagihanSiswa;
use App\Models\Unit;
use App\Models\Vendor;
use App\Services\PayrollCalculatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WriteController extends Controller
{
    public function storeTagihanSiswa(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::WriteTagihanSiswa->value), 403, 'Token tidak memiliki akses tulis tagihan siswa.');

        $data = $request->validate([
            'kode_unit' => ['required', 'string', 'exists:units,kode_unit'],
            'kode_siswa' => ['required', 'string', 'max:50'],
            'nama_siswa' => ['nullable', 'string', 'max:255'],
            'jenis_tagihan' => ['required', 'string', 'in:spp,uang_pangkal,boarding_fee,kegiatan'],
            'periode' => ['required', 'string', 'max:20'],
            'nominal' => ['required', 'numeric', 'min:0.01', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $unit = Unit::query()->where('kode_unit', $data['kode_unit'])->firstOrFail();
        $siswa = Siswa::query()->where('kode_siswa', $data['kode_siswa'])->first();
        $namaSiswa = (string) ($siswa !== null ? $siswa->nama_siswa : ($data['nama_siswa'] ?? ''));

        abort_if($namaSiswa === '', 422, 'nama_siswa wajib diisi jika kode_siswa belum tersinkron.');

        abort_if(
            TagihanSiswa::sudahAda($unit->id, $data['kode_siswa'], $data['jenis_tagihan'], $data['periode']),
            409,
            'Tagihan jenis ini untuk siswa dan periode tersebut sudah ada.',
        );

        $tagihan = TagihanSiswa::query()->create([
            'unit_id' => $unit->id,
            'kode_siswa' => $data['kode_siswa'],
            'nama_siswa' => $namaSiswa,
            'jenis_tagihan' => $data['jenis_tagihan'],
            'periode' => $data['periode'],
            'nominal' => $data['nominal'],
            'sisa_tagihan' => $data['nominal'],
            'status' => 'belum_bayar',
            'jatuh_tempo' => $data['jatuh_tempo'],
        ]);

        $tagihan->load('unit:id,kode_unit,nama');

        return (new TagihanSiswaResource($tagihan))->response()->setStatusCode(201);
    }

    public function storeHutangVendor(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::WriteHutangVendor->value), 403, 'Token tidak memiliki akses tulis hutang vendor.');

        $data = $request->validate([
            'kode_unit' => ['required', 'string', 'exists:units,kode_unit'],
            'kode_vendor' => ['required_without:vendor_id', 'nullable', 'string', 'exists:vendors,kode_vendor'],
            'vendor_id' => ['required_without:kode_vendor', 'nullable', 'integer', 'exists:vendors,id'],
            'nomor_invoice' => ['nullable', 'string', 'max:100'],
            'deskripsi' => ['required', 'string'],
            'nominal' => ['required', 'numeric', 'min:0.01', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $unit = Unit::query()->where('kode_unit', $data['kode_unit'])->firstOrFail();
        $vendor = filled($data['kode_vendor'] ?? null)
            ? Vendor::query()->where('kode_vendor', $data['kode_vendor'])->firstOrFail()
            : Vendor::query()->findOrFail((int) $data['vendor_id']);

        abort_if(
            filled($data['nomor_invoice'] ?? null) && HutangVendor::query()
                ->where('unit_id', $unit->id)->where('vendor_id', $vendor->id)->where('nomor_invoice', $data['nomor_invoice'])->exists(),
            409,
            'Nomor invoice vendor ini sudah tercatat.',
        );

        $hutang = HutangVendor::query()->create([
            'unit_id' => $unit->id,
            'vendor_id' => $vendor->id,
            'nomor_invoice' => $data['nomor_invoice'] ?? null,
            'deskripsi' => $data['deskripsi'],
            'nominal' => $data['nominal'],
            'jatuh_tempo' => $data['jatuh_tempo'],
            'status' => 'belum_lunas',
        ]);

        $hutang->load(['unit:id,kode_unit,nama', 'vendor:id,nama']);

        return (new HutangVendorResource($hutang))->response()->setStatusCode(201);
    }

    public function pushPenggajianPresensi(Request $request, PayrollCalculatorService $calculator): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::WritePenggajian->value), 403, 'Token tidak memiliki akses tulis penggajian.');

        $data = $request->validate([
            'kode_unit' => ['required', 'string', 'exists:units,kode_unit'],
            'periode' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'gaji_pokok_default' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'items' => ['required', 'array', 'min:1', 'max:500'],
            'items.*.kode_pegawai' => ['required', 'string', 'max:50'],
            'items.*.nama_pegawai' => ['nullable', 'string', 'max:255'],
            'items.*.gaji_pokok' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'items.*.hadir' => ['required', 'integer', 'min:0', 'max:31'],
            'items.*.terlambat' => ['nullable', 'integer', 'min:0', 'max:31'],
            'items.*.alpha' => ['nullable', 'integer', 'min:0', 'max:31'],
            'items.*.lembur_jam' => ['nullable', 'numeric', 'min:0', 'max:200'],
        ]);

        $unit = Unit::query()->where('kode_unit', $data['kode_unit'])->firstOrFail();
        $gajiPokokDefault = (float) ($data['gaji_pokok_default'] ?? 3500000);
        $diproses = 0;
        $dilewati = 0;

        foreach ($data['items'] as $row) {
            $kodePegawai = $row['kode_pegawai'];
            $existing = Penggajian::query()
                ->where('unit_id', $unit->id)
                ->where('kode_pegawai', $kodePegawai)
                ->where('periode', $data['periode'])
                ->first();

            if ($existing && $existing->status === 'dibayar') {
                $dilewati++;

                continue;
            }

            $karyawan = Karyawan::query()->where('kode_pegawai', $kodePegawai)->first();
            $namaPegawai = (string) ($karyawan !== null ? $karyawan->nama_pegawai : ($row['nama_pegawai'] ?? $kodePegawai));

            $gajiPokok = isset($row['gaji_pokok'])
                ? (float) $row['gaji_pokok']
                : ($existing
                    ? (float) $existing->gaji_pokok
                    : (float) (Penggajian::query()
                        ->where('unit_id', $unit->id)
                        ->where('kode_pegawai', $kodePegawai)
                        ->orderByDesc('periode')
                        ->value('gaji_pokok') ?? $gajiPokokDefault));

            $presensi = [
                'hari_hadir' => (int) $row['hadir'],
                'jumlah_terlambat' => (int) ($row['terlambat'] ?? 0),
                'jumlah_alpha' => (int) ($row['alpha'] ?? 0),
                'jam_lembur' => (float) ($row['lembur_jam'] ?? 0),
            ];

            $hasil = $calculator->hitungDariPresensi($gajiPokok, $presensi);

            Penggajian::query()->updateOrCreate(
                [
                    'unit_id' => $unit->id,
                    'kode_pegawai' => $kodePegawai,
                    'periode' => $data['periode'],
                ],
                [
                    'nama_pegawai' => $namaPegawai,
                    'gaji_pokok' => $gajiPokok,
                    'tunjangan' => $hasil['tunjangan'],
                    'potongan' => $hasil['potongan'],
                    'hari_hadir' => $presensi['hari_hadir'],
                    'jumlah_terlambat' => $presensi['jumlah_terlambat'],
                    'jumlah_alpha' => $presensi['jumlah_alpha'],
                    'jam_lembur' => $presensi['jam_lembur'],
                    'sumber_presensi' => 'api_presensi',
                    'total_gaji' => $hasil['total_gaji'],
                    'status' => 'draft',
                ],
            );

            $diproses++;
        }

        return response()->json([
            'data' => [
                'kode_unit' => $unit->kode_unit,
                'periode' => $data['periode'],
                'diproses' => $diproses,
                'dilewati_dibayar' => $dilewati,
            ],
        ]);
    }
}
