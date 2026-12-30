<?php

namespace App\Exceptions;

use Exception;

class BusinessRuleException extends Exception
{
    public function __construct(
        string $message,
        public readonly int $statusCode = 422,
        public readonly array $errors = []
    ) {
        parent::__construct($message, $statusCode);
    }
}