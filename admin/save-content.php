<?php
header('Content-Type: application/json');

// Ensure request is POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée. Seul POST est accepté.']);
    exit;
}

// Get the raw POST content
$jsonRaw = file_get_contents('php://input');

if (empty($jsonRaw)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Données vides reçues.']);
    exit;
}

// Validate JSON
$data = json_decode($jsonRaw, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'JSON invalide : ' . json_last_error_msg()]);
    exit;
}

// Define paths
$targetFile = dirname(__DIR__) . '/data/content.json';
$backupFile = dirname(__DIR__) . '/data/content.json.bak';

// Check if directory exists
$dataDir = dirname($targetFile);
if (!is_dir($dataDir)) {
    if (!mkdir($dataDir, 0755, true)) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Impossible de créer le dossier data/.']);
        exit;
    }
}

// Backup current file if it exists
if (file_exists($targetFile)) {
    if (!copy($targetFile, $backupFile)) {
        // Log backup warning, but don't halt save
        error_log("Failed to create backup of content.json");
    }
}

// Save the new data (pretty printed, with unescaped slashes and unicode)
$jsonFormatted = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

if (file_put_contents($targetFile, $jsonFormatted) !== false) {
    echo json_encode(['success' => true, 'message' => 'Contenu sauvegardé avec succès !']);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Impossible d\'écrire dans le fichier content.json.']);
}
?>
