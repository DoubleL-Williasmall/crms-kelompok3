<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use DateTimeImmutable;

class RentalBusinessService
{
    public function validateRenterAge(int $age, int $minAge = 21): void
    {
        if ($age < $minAge) {
            throw new BusinessRuleException(
                "Minimal usia penyewa {$minAge} tahun (BR-02).",
                422,
                ['age' => ["Usia {$age} tahun belum memenuhi syarat."]]
            );
        }
    }

    public function calculateRentalCost(
        string $startAt,
        string $endAt,
        int $dailyRate,
        int $discount = 0
    ): array {
        $start = new DateTimeImmutable($startAt);
        $end = new DateTimeImmutable($endAt);

        if ($end <= $start) {
            throw new BusinessRuleException(
                'Waktu selesai sewa harus lebih besar dari waktu mulai (BR-06).',
                422,
                ['schedule' => ['Rentang waktu tidak valid.']]
            );
        }

        $seconds = $end->getTimestamp() - $start->getTimestamp();
        $days = max(1, (int) ceil($seconds / 86400));
        $subtotal = $days * $dailyRate;
        $total = max(0, $subtotal - $discount);

        return [
            'days' => $days,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'total' => $total,
        ];
    }

    public function assertNoScheduleConflict(
        array $existingBookings,
        string $newStartAt,
        string $newEndAt,
        int $bufferHours = 2
    ): void {
        $newStart = (new DateTimeImmutable($newStartAt))->modify("-{$bufferHours} hours");
        $newEnd = (new DateTimeImmutable($newEndAt))->modify("+{$bufferHours} hours");

        foreach ($existingBookings as $booking) {
            $bStart = new DateTimeImmutable($booking['start_at']);
            $bEnd = new DateTimeImmutable($booking['end_at']);

            if ($newStart < $bEnd && $newEnd > $bStart) {
                throw new BusinessRuleException(
                    "Jadwal bentrok dengan buffer {$bufferHours} jam (BR-08).",
                    409,
                    ['conflict_booking_id' => [$booking['id'] ?? 'unknown']]
                );
            }
        }
    }

    public function calculateLateFee(
        string $scheduledReturnAt,
        string $actualReturnAt,
        int $hourlyFee
    ): int {
        $scheduled = new DateTimeImmutable($scheduledReturnAt);
        $actual = new DateTimeImmutable($actualReturnAt);

        if ($actual <= $scheduled) {
            return 0;
        }

        $lateHours = (int) ceil(($actual->getTimestamp() - $scheduled->getTimestamp()) / 3600);
        return $lateHours * $hourlyFee;
    }

    public function calculateCancellationRefund(
        int $paidAmount,
        string $status,
        int $hoursBeforePickup
    ): array {
        if ($status === 'no_show') {
            throw new BusinessRuleException(
                'Booking berstatus no-show tidak berhak atas refund (BR-14).',
                422
            );
        }

        $refundPercent = match (true) {
            $hoursBeforePickup >= 24 => 100,
            $hoursBeforePickup >= 6 => 50,
            default => 0,
        };

        $refundAmount = (int) round($paidAmount * ($refundPercent / 100));

        return [
            'refund_percent' => $refundPercent,
            'refund_amount' => $refundAmount,
            'penalty_amount' => $paidAmount - $refundAmount,
        ];
    }
}
