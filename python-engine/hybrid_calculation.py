import pandas as pd
import numpy as np
from sklearn.cluster import KMeans
import json
import sys

def normalize_matrix(matrix, min_values=None, max_values=None):
    """Normalize matrix using min-max normalization"""
    if min_values is None:
        min_values = matrix.min(axis=0)
    if max_values is None:
        max_values = matrix.max(axis=0)
    
    # Avoid division by zero
    range_values = max_values - min_values
    range_values[range_values == 0] = 1
    
    normalized = (matrix - min_values) / range_values
    return normalized, min_values, max_values

def calculate_saw(data, weights):
    """Calculate SAW (Simple Additive Weighting) scores"""
    # Extract criteria values
    criteria_names = ['kehadiran', 'pedagogik', 'profesional', 'kompetensi', 'sosial']
    criteria_data = []
    
    for teacher in data:
        row = [teacher.get(criteria, 0) for criteria in criteria_names]
        criteria_data.append(row)
    
    matrix = np.array(criteria_data, dtype=float)
    
    # Normalize the matrix
    normalized_matrix, min_vals, max_vals = normalize_matrix(matrix)
    
    # Apply weights (convert percentage to decimal)
    weight_array = np.array([w['weight'] / 100.0 for w in weights])
    
    # Calculate weighted scores
    weighted_scores = normalized_matrix * weight_array
    
    # Sum to get final SAW scores
    saw_scores = weighted_scores.sum(axis=1)
    
    return saw_scores, normalized_matrix

def calculate_kmeans(scores, n_clusters=3):
    """Apply K-Means clustering to SAW scores"""
    # Reshape scores for K-Means
    X = scores.reshape(-1, 1)
    
    # Apply K-Means with 3 clusters
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    kmeans.fit(X)
    
    clusters = kmeans.labels_
    centroids = kmeans.cluster_centers_.flatten()
    
    # Sort centroids and map cluster labels
    # Cluster 1: Sangat Baik (highest centroid)
    # Cluster 2: Baik (middle centroid)
    # Cluster 3: Butuh Pembinaan (lowest centroid)
    sorted_centroid_indices = np.argsort(centroids)[::-1]
    
    cluster_mapping = {}
    for new_label, old_label in enumerate(sorted_centroid_indices):
        cluster_mapping[old_label] = new_label + 1  # 1, 2, 3
    
    # Map clusters
    mapped_clusters = np.array([cluster_mapping[c] for c in clusters])
    
    # Get cluster labels
    cluster_labels = {
        1: 'Sangat Baik',
        2: 'Baik',
        3: 'Butuh Pembinaan'
    }
    
    # Calculate distances to centroids
    distances = kmeans.transform(X)
    centroid_distances = [distances[i, clusters[i]] for i in range(len(clusters))]
    
    return mapped_clusters, centroids, centroid_distances, cluster_labels

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No input data provided"}))
        sys.exit(1)
    
    try:
        input_data = json.loads(sys.argv[1])
    except json.JSONDecodeError as e:
        print(json.dumps({"error": f"Invalid JSON input: {str(e)}"}))
        sys.exit(1)
    
    teachers = input_data.get('teachers', [])
    weights = input_data.get('weights', [])
    period = input_data.get('period', '')
    
    if not teachers:
        print(json.dumps({"error": "No teacher data provided"}))
        sys.exit(1)
    
    if not weights:
        print(json.dumps({"error": "No weights provided"}))
        sys.exit(1)
    
    # Calculate SAW scores
    saw_scores, normalized_matrix = calculate_saw(teachers, weights)
    
    # Rank teachers based on SAW scores
    ranks = np.argsort(np.argsort(-saw_scores)) + 1  # Rank 1 is highest score
    
    # Apply K-Means clustering
    clusters, centroids, centroid_distances, cluster_labels = calculate_kmeans(saw_scores)
    
    # Prepare results
    results = {
        'period': period,
        'scores': [],
        'clusters': [],
        'centroids': {
            'sangat_baik': float(centroids[0]),
            'baik': float(centroids[1]),
            'butuh_pembinaan': float(centroids[2])
        }
    }
    
    for i, teacher in enumerate(teachers):
        score_result = {
            'teacherId': teacher['teacherId'],
            'fullName': teacher['fullName'],
            'kehadiran': float(teacher['kehadiran']),
            'pedagogik': float(teacher['pedagogik']),
            'profesional': float(teacher['profesional']),
            'kompetensi': float(teacher['kompetensi']),
            'sosial': float(teacher['sosial']),
            'totalScore': float(saw_scores[i]),
            'rank': int(ranks[i])
        }
        results['scores'].append(score_result)
        
        cluster_result = {
            'teacherId': teacher['teacherId'],
            'cluster': int(clusters[i]),
            'clusterLabel': cluster_labels[clusters[i]],
            'centroidDistance': float(centroid_distances[i])
        }
        results['clusters'].append(cluster_result)
    
    # Output results as JSON
    print(json.dumps(results))

if __name__ == '__main__':
    main()
