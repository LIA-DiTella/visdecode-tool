import matplotlib.pyplot as plt
import numpy as np

# Data Preparation
incidents = np.array([3, 5, 7, 9, 11, 13, 15])
without_uav = np.array([0.1, 0.2, 0.4, 0.4, 0.9, 1.4, 2.6])
with_uav = np.array([0.05, 0.15, 0.3, 0.35, 0.7, 0.9, 1.4])

# Error values (for error bars)
error_without_uav = np.random.uniform(0.01, 0.05, len(incidents))
error_with_uav = np.random.uniform(0.01, 0.05, len(incidents))

# Plotting the Data
fig, ax = plt.subplots(figsize=(8, 8))

# Plotting the lines with error bars
ax.errorbar(incidents, without_uav, yerr=error_without_uav, label='Without UAV support', fmt='-o', color='red', capsize=5, linestyle='dashed')
ax.errorbar(incidents, with_uav, yerr=error_with_uav, label='With UAV support', fmt='-s', color='blue', capsize=5, linestyle='dashed')

# Customizing the plot
ax.set_title('Incident Delay vs. Incidents', fontsize=16)
ax.set_xlabel('Incidents', fontsize=14)
ax.set_ylabel('Total incident delay (vehicle hours)', fontsize=14)
ax.legend(loc='upper left', fontsize=12)
ax.grid(True)
plt.savefig("/home/valenb/Documents/Investigacion/CreacionDB/DBCreationVisDecode/Analisis_CharXiv/confirmed_imgs/803_coded.png")
plt.show()