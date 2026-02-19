import matplotlib.pyplot as plt
import numpy as np

# Data
x = np.array([0, 0.5, 1, 1.5, 2])
y1 = np.array([8.2, 8.3, 7.8, 7.6, 7.4])
y2 = np.array([8.4, 8.2, 8.0, 9.0, 9.5])
y3 = np.array([8.1, 8.3, 8.5, 8.8, 8.6])
y4 = np.array([7.9, 8.1, 7.6, 7.4, 7.2])
y5 = np.array([8.0, 8.2, 8.4, 8.7, 8.9])

# Plot
fig, ax = plt.subplots(figsize=(10, 6))
ax.plot(x, y1, label='Layer_7', marker='o')
ax.plot(x, y2, label='Layer_8', marker='o')
ax.plot(x, y3, label='Layer_9', marker='o')
ax.plot(x, y4, label='Layer_10', marker='o')
ax.plot(x, y5, label='Layer_11', marker='o')

# Customization
ax.set_title('(a) Action Probability on VQA2.0', fontsize=14, fontweight='bold')
ax.set_xlabel('GPU hours', fontsize=14, fontweight='bold')
ax.set_ylabel('Probability', fontsize=14, fontweight='bold')
ax.legend(loc='upper left', fontsize=12)
ax.grid(True, linestyle='-.', linewidth=0.7)
ax.set_xticks(x)
ax.set_yticks(np.arange(7.0, 10.1, 0.5))
ax.set_yticklabels(['{:.1f}%'.format(x) for x in np.arange(7.0, 10.1, 0.5)], fontsize=12)

# Save plot
plt.tight_layout()
plt.show()