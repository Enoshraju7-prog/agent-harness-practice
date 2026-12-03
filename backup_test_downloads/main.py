# Reads sensor_data.csv and prints the average temperature
import csv

with open("sensor_data.csv") as f:
    temps = [float(row["temp_c"]) for row in csv.DictReader(f)]
print(f"Average temp: {sum(temps) / len(temps):.1f} C")
