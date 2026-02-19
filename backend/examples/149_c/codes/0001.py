import matplotlib.pyplot as plt
import numpy as np

# Data
model_sizes = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
write_pm = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
encrypt_pm = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]
write_ssd = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500]
encrypt_ssd = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200]

# Setup figure and subplots
fig, ax = plt.subplots(figsize=(10, 5))

# Bar width and spacing
bar_width = 0.2
x = np.arange(len(model_sizes))  # Label locations for model sizes

# Colors
palette = ['#FFD700', '#F08080', '#6495ED', '#9ACD32']
edge_color = 'black'  # Outline color for the bars

# Plotting bars
bars1 = ax.bar(x - 1.5 * bar_width, write_pm, width=bar_width, color=palette[0], edgecolor=edge_color, label='Write (PM)')
bars2 = ax.bar(x - 0.5 * bar_width, encrypt_pm, width=bar_width, color=palette[1], edgecolor=edge_color, label='Encrypt (PM)')
bars3 = ax.bar(x + 0.5 * bar_width, write_ssd, width=bar_width, color=palette[2], edgecolor=edge_color, label='Write (SSD)')
bars4 = ax.bar(x + 1.5 * bar_width, encrypt_ssd, width=bar_width, color=palette[3], edgecolor=edge_color, label='Encrypt (SSD)')

# Title and labels
ax.set_title('sgx-emlPm - Mirroring Step: Save', fontsize=16, pad=20)
ax.set_xlabel('Model Size (MB)', fontsize=14)
ax.set_ylabel('Latency (ms)', fontsize=14)
ax.set_xticks(x)
ax.set_xticklabels(model_sizes, fontsize=14)
ax.legend(loc='upper left', fontsize=12)

# Add gridlines
ax.grid(True, which='both', axis='y', linestyle='--', alpha=0.7)

# Adjust layout to prevent overlap
plt.tight_layout()

# Save the figure
plt.show()
