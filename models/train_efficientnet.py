import tensorflow as tf
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras import layers, models
from tensorflow.keras.callbacks import ReduceLROnPlateau, EarlyStopping, ModelCheckpoint
import os
import numpy as np

def build_efficientnet(input_shape=(224, 224, 3), num_classes=7):
    # Load EfficientNetB0 without top classification layers
    base_model = EfficientNetB0(include_top=False, input_shape=input_shape, weights='imagenet')
    
    # Freeze the base model layers initially
    base_model.trainable = False
    
    # Flatten the model structure by connecting directly to base_model.output
    x = layers.GlobalAveragePooling2D()(base_model.output)
    x = layers.Dropout(0.3)(x) # Slightly increased dropout for better generalization
    outputs = layers.Dense(num_classes, activation='softmax')(x)
    
    model = models.Model(base_model.input, outputs)
    
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3), 
                  loss='categorical_crossentropy', 
                  metrics=['accuracy'])
    return model, base_model

def get_class_weights(dataset_dir, class_names):
    """
    Computes mathematical weights for each class to heavily penalize
    misclassifications of rare diseases (like Dermatofibroma) vs common moles (Nevi).
    """
    class_counts = []
    total_images = 0
    for class_name in class_names:
        class_dir = os.path.join(dataset_dir, class_name)
        count = len(os.listdir(class_dir)) if os.path.exists(class_dir) else 0
        class_counts.append(count)
        total_images += count
        
    num_classes = len(class_names)
    class_weights = {}
    for i, count in enumerate(class_counts):
        # standard formula for balancing weights
        weight = total_images / (num_classes * (count + 1))
        class_weights[i] = weight
        print(f"Class: {class_names[i]}, Count: {count}, Weight: {weight:.2f}")
        
    return class_weights

def train_model():
    print("Building EfficientNet-B0 classification model...")
    model, base_model = build_efficientnet()
    
    dataset_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dataset")
    
    if not os.path.exists(dataset_dir) or len(os.listdir(dataset_dir)) == 0:
        print(f"Error: Dataset not found at {dataset_dir}")
        print("Please run create_sample_dataset.py first, or provide a real dataset.")
        return
        
    print(f"Loading dataset from {dataset_dir}...")
    
    # Load datasets
    train_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="training",
        seed=123,
        image_size=(224, 224),
        batch_size=8,
        label_mode='categorical'
    )
    
    val_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="validation",
        seed=123,
        image_size=(224, 224),
        batch_size=8,
        label_mode='categorical'
    )
    
    # Calculate class weights
    class_weights = get_class_weights(dataset_dir, train_ds.class_names)

    # Advanced Data Augmentation
    data_augmentation = tf.keras.Sequential([
        layers.RandomFlip("horizontal_and_vertical"),
        layers.RandomRotation(0.2),
        layers.RandomZoom(0.2),
        layers.RandomContrast(0.2),
        layers.RandomBrightness(0.2)
    ])
    
    # Apply augmentation to training dataset ONLY
    train_ds = train_ds.map(lambda x, y: (data_augmentation(x, training=True), y))
    
    # Optimize performance
    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)

    model_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "skin_disease_model.keras")

    # Professional callbacks
    callbacks = [
        # Reduce LR if validation loss stops improving
        ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=2, min_lr=1e-5, verbose=1),
        # Stop early if the model is definitely done learning to save time
        EarlyStopping(monitor='val_loss', patience=4, restore_best_weights=True, verbose=1),
        # Save the absolute best model
        ModelCheckpoint(model_path, monitor='val_accuracy', save_best_only=True, verbose=1)
    ]

    # PHASE 1: Train just the top layer
    print("\n--- Phase 1: Training Top Classification Layer (15 Epochs) ---")
    history_phase1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=15,
        class_weight=class_weights,
        callbacks=callbacks
    )
    
    # PHASE 2: Fine-tune top layers of base model
    print("\n--- Phase 2: Fine-Tuning Upper Convolutional Layers (10 Epochs) ---")
    base_model.trainable = True
    # Freeze bottom layers, fine-tune top 40 layers
    for layer in base_model.layers[:-40]:
        layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )

    history_phase2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=10,
        class_weight=class_weights,
        callbacks=callbacks
    )

    print(f"Full training completed! Best model saved to {model_path}!")

if __name__ == "__main__":
    train_model()
