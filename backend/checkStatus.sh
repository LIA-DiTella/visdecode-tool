#!/bin/bash

while true; do
    # Check if the Ollama server is running by looking for a process listening on port 11434 and filtering for "python" and returning true or false
    if [ $(curl http://localhost:11434/ 2>/dev/null | grep "Ollama is running" | wc -l) -gt 0 ]; then
        ollamaStatus="true"
    else
        ollamaStatus="false"    
    fi

    if [ $(lsof -i:5005 | grep "python" | wc -l) -gt 0 ]; then
        chartCoderStatus="true"
    else
        chartCoderStatus="false"    
    fi

    # Return the status as a JSON object
    echo "{\"ollamaServer\": $ollamaStatus, \"chartCoderServer\": $chartCoderStatus}"

    # save json status to a file
    echo "{\"ollamaServer\": $ollamaStatus, \"chartCoderServer\": $chartCoderStatus}" > status.json

    sleep 5
done