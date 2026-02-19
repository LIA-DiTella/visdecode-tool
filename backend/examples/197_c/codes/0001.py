
import matplotlib.pyplot as plt
import numpy as np

# Data for plotting
np.random.seed(42)
data_clean = np.random.normal(7, 1.2, 1000)
data_backdoor = np.random.normal(8, 1.2, 1000)

# Create the figure and axis
fig, ax = plt.subplots(figsize=(10, 6))

# Plot the histograms
ax.hist(data_clean, bins=40, alpha=0.6, label='Clean', color='#6495ED')
ax.hist(data_backdoor, bins=40, alpha=0.6, label='Backdoor', color='#F08080')

# Set labels and title
ax.set_xlabel('Entropy', fontsize=14)
ax.set_ylabel('Probability (%)', fontsize=14)
ax.set_title('Pract RResNet-18, GTSRB', fontsize=16)

# Add legend
ax.legend(loc='upper left', fontsize=12, frameon=True, fancybox=True, shadow=True, borderpad=1)

# Save the plot
plt.tight_layout()

# Do not show the plot
plt.show()