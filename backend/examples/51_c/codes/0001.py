import matplotlib.pyplot as plt
import numpy as np

# Data
ObjectNet = ['R50-ImageNet', 'SimCLR-ft', 'VI-I', 'EfficientNet-B5', 'BIT-R101x3']
Default = [0.01, 0.03, 0.02, 0.12, 0.25]
Best = [0.02, 0.05, 0.03, 0.15, 0.30]
FixRes = [0.05, 0.06, 0.04, 0.20, 0.27]

# Set figure size
plt.figure(figsize=(10, 6))

# Set bar width
bar_width = 0.25

# Set positions of bars on X axis
r1 = np.arange(len(ObjectNet))
r2 = [x + bar_width for x in r1]
r3 = [x + bar_width for x in r2]

# Make the plot
plt.bar(r1, Default, color='#1f77b4', width=bar_width, edgecolor='grey', label='Default')
plt.bar(r2, Best, color='#ff7f0e', width=bar_width, edgecolor='grey', label='Best')
plt.bar(r3, FixRes, color='#2ca02c', width=bar_width, edgecolor='grey', label='FixRes')

# Add xticks on the middle of the group bars
plt.xlabel('ObjectNet', fontweight='bold', fontsize=15)
plt.xticks([r + bar_width for r in range(len(ObjectNet))], ObjectNet, fontsize=15)

# Create legend & Show graphic
plt.legend(loc='upper left', bbox_to_anchor=(0.1, 1), fontsize=15)

# Add gridlines
plt.grid(axis='y', linestyle='-', alpha=0.5)

# Set y-axis label
plt.ylabel('Accuracy', fontsize=15)

# Set title
plt.title('ImageNet-A', fontsize=15)

# Save the plot
plt.tight_layout()
plt.show()
