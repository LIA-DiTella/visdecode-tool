import matplotlib 
import matplotlib.pyplot as plt
import numpy as np

# Data Preparation
epochs = np.array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
PD_HDDPG_proposed = np.array([-0.45, -0.42, -0.39, -0.36, -0.33, -0.30, -0.27, -0.24, -0.21, -0.18])
PD_HDDPG_plain = np.array([-0.50, -0.47, -0.44, -0.41, -0.38, -0.35, -0.32, -0.29, -0.26, -0.23])
LO_CU = np.array([-0.60, -0.58, -0.56, -0.54, -0.52, -0.50, -0.48, -0.46, -0.44, -0.42])
RCU = np.array([-0.70, -0.68, -0.66, -0.64, -0.62, -0.60, -0.58, -0.56, -0.54, -0.52])

# Plot Configuration and Rendering
fig, ax = plt.subplots(figsize=(10, 6))

# Plotting the data
ax.plot(epochs, PD_HDDPG_proposed, marker='>', linestyle='-.', color='#4682b4', label='PD-HDDPG, proposed')
ax.plot(epochs, PD_HDDPG_plain, marker='<', linestyle='--', color='#d62728', label='PD-HDDPG, plain')
ax.plot(epochs, LO_CU, marker='>', linestyle='-.', color='#2ca02c', label='LO-CU')
ax.plot(epochs, RCU, marker='s', linestyle=':', color='#ff7f0e', label='RCU')

# Filling the area under the curves
ax.fill_between(epochs, PD_HDDPG_proposed, PD_HDDPG_plain, color='#4682b4', alpha=0.1)
ax.fill_between(epochs, PD_HDDPG_plain, LO_CU, color='#d62728', alpha=0.1)
ax.fill_between(epochs, LO_CU, RCU, color='#2ca02c', alpha=0.1)
ax.fill_between(epochs, RCU, color='#ff7f0e', alpha=0.1)

# Adding labels and title
ax.set_xlabel('Epoch', fontsize=14)
ax.set_ylabel('Average caching reward', fontsize=14)
ax.set_title('PD-HDDPG', fontsize=18)

# Adding legend
ax.legend(loc='lower right', fontsize=12, frameon=True, fancybox=True, framealpha=0.5, edgecolor='#000000')

# Setting the x-axis to log scale
ax.set_xscale('log')

plt.show()