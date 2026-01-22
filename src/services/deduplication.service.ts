import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import { db, Photo } from '@/db/db';

// Singleton model loader
let model: mobilenet.MobileNet | null = null;

export async function loadModel() {
    if (!model) {
        // In a real app, you might want to load this from indexedDB or local cache if possible
        model = await mobilenet.load();
    }
    return model;
}

export async function generateEmbedding(imgElement: HTMLImageElement) {
    const net = await loadModel();
    // Get intermediate activation or just use classification logits capabilities
    // For true embedding, we'd slice the model. MobileNet infer returns logits by default.
    // This is a simplified example.
    const embedding = net.infer(imgElement, true); // true = embedding
    const data = await embedding.data();
    embedding.dispose();
    return Array.from(data);
}

function cosineSimilarity(a: number[], b: number[]) {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    return dotProduct / (magnitudeA * magnitudeB);
}

export async function findDuplicates(threshold = 0.9) {
    const photos = await db.photos.toArray();
    const duplicates: Photo[][] = [];
    const visited = new Set<string>();

    for (let i = 0; i < photos.length; i++) {
        if (visited.has(photos[i].id)) continue;
        if (!photos[i].embedding) continue;

        const group = [photos[i]];
        visited.add(photos[i].id);

        for (let j = i + 1; j < photos.length; j++) {
            if (visited.has(photos[j].id)) continue;
            if (!photos[j].embedding) continue;

            const sim = cosineSimilarity(photos[i].embedding!, photos[j].embedding!);
            if (sim >= threshold) {
                group.push(photos[j]);
                visited.add(photos[j].id);
            }
        }

        if (group.length > 1) {
            duplicates.push(group);
        }
    }

    return duplicates;
}
