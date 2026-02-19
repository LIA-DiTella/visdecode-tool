import matplotlib
import matplotlib.pyplot as plt
import numpy as np

# Data
model_sizes = ['2B', '6B', '8B', '10B']
zero_ro_offload = [27, 30, 34, 35]
zero_ro_offload_dpu = [31, 37, 39, 40]

# Setup figure and subplots
fig, ax = plt.subplots(figsize=(10, 5))

# Bar width and spacing
bar_width = 0.3
x = np.arange(len(model_sizes))  # Label locations for model sizes

# Colors
palette = ['#4682B4', '#FF7F0E']
edge_color = 'black'  # Outline color for the bars

# Bar plots
bars1 = ax.bar(x - bar_width/2, zero_ro_offload, width=bar_width, color=palette[0], edgecolor=edge_color, label='Zero-RO-Offload w/o DPU')
bars2 = ax.bar(x + bar_width/2, zero_ro_offload_dpu, width=bar_width, color=palette[1], edgecolor=edge_color, label='Zero-RO-Offload w/ DPU')

# Title and labels
ax.set_title('Throughput per GPU (TFLOPS)', fontsize=16, pad=20)
ax.set_xlabel('Model size (billion parameter)', fontsize=14)
ax.set_ylabel('Throughput per GPU (TFLOPS)', fontsize=14)
ax.set_xticks(x)
ax.set_xticklabels(model_sizes, fontsize=14)
ax.legend(loc='upper left', bbox_to_anchor=(0.0, 1.15), fontsize=14, frameon=False)

# Add gridlines
ax.grid(True, which='both', axis='y', linestyle='-', alpha=0.5)

# Remove the top and right spines (borders)
ax.spines['right'].set_visible(False)
ax.spines['top'].set_visible(False)

# Adjust layout to prevent overlap and provide space for the legend
plt.tight_layout()

# Do not show plot
plt.show()
 