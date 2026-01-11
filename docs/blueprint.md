# **App Name**: CheopsPrintCost

## Core Features:

- File Upload and Processing: Enable users to upload STL or OBJ files via drag-and-drop, storing metadata in Firestore.
- 3D Model Viewer: Display the uploaded 3D model using @react-three/fiber and Three.js for visual confirmation.
- Volume Calculation: Analyze the 3D model's geometry to estimate its volume in cubic centimeters (cm³).
- Cost Estimation: Calculate the estimated printing cost based on a base fee of €5.00, material cost of €0.03/gram for PLA+ filament, and machine time estimation using the calculated volume and tool.
- Printer Volume Validation: Check if the 3D model fits within the build volume of either a 220x220x300mm or 400x400x500mm printer.
- Request Quote: Allow users to submit a quote request, saving the file metadata and cost estimate to Firestore for review and processing.

## Style Guidelines:

- Primary color: Dark slate gray (#374151) to evoke a modern, industrial feel.
- Background color: Even darker gray (#1F2937) for contrast and to maintain a dark theme.
- Accent color: Electric blue (#0EA5E9) for interactive elements and highlights, providing a tech-focused aesthetic.
- Body text: 'Inter' (sans-serif) for clean and readable text throughout the application.
- Headline text: 'Space Grotesk' (sans-serif) for a modern, techy feel.
- Use a set of streamlined icons, in white or light gray, representing file types, actions, and data visualization.
- Employ a modular layout with clear sections for file uploading, model viewing, parameter adjustments, and cost estimation.
- Incorporate subtle animations to confirm file uploads, show processing states, and guide user interactions.