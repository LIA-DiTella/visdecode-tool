import matplotlib
import matplotlib.pyplot as plt
import numpy as np
import os

# Data for plotting
x = np.array([0, 250, 500, 750, 1000])
y1 = np.array([2.5, 2.5, 2.5, 2.5, 2.5])
y2 = np.array([2.0, 5.0, 8.0, 12.0, 18.0])
y3 = np.array([1.5, 3.5, 6.0, 9.0, 14.0])
y4 = np.array([1.0, 2.5, 4.5, 7.0, 11.0])

# Create the figure and axis
fig, ax = plt.subplots(figsize=(10, 6))

# Plot the data
ax.plot(x, y1, label='ResNet-50 baseline', color='red', linestyle='--', linewidth=2)
ax.plot(x, y2, label='Sparse weights', color='blue', linestyle='-', linewidth=2)
ax.plot(x, y3, label='Dense weights', color='orange', linestyle='-', linewidth=2)
ax.plot(x, y4, label='RTF same leakage', color='green', linestyle='-', linewidth=2)

# Set labels and title
ax.set_xlabel('Number of clients', fontsize=18)
ax.set_ylabel('Train time (s)', fontsize=18)

# Set the legend
ax.legend(loc='upper left', fontsize=16)

# Set the tick labels
ax.tick_params(axis='both', which='major', labelsize=18)

# Save the plot
save_path = 'generate_data/chart/data/batch20240919/plots/19182110702.png'
os.makedirs(os.path.dirname(save_path), exist_ok=True)
plt.tight_layout()

# Show the plot
plt.show()
 